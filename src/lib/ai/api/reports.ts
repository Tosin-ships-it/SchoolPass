import 'server-only';
import crypto from 'node:crypto';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { logEvent } from '@/lib/logging';

export const ReportReasonSchema = z.enum(['WRONG', 'OUTDATED', 'NO_ANSWER', 'OTHER']);
export type ReportReasonValue = z.infer<typeof ReportReasonSchema>;

export const CreateAnswerReportSchema = z.object({
  question: z.string().trim().min(1, 'Question is required.').max(1000),
  answer: z.string().trim().min(1, 'Answer is required.').max(4000),
  reason: ReportReasonSchema,
  note: z.string().trim().max(500).optional(),
});

export interface ReportRequestContext {
  parentId?: string;
}

export function buildReportFingerprint(
  question: string,
  answer: string,
  reason: ReportReasonValue
): string {
  return crypto
    .createHash('sha256')
    .update(`${question.trim()}\n---\n${answer.trim()}\n---\n${reason}`)
    .digest('hex');
}

export async function handleCreateAnswerReport(
  req: Request,
  context?: ReportRequestContext
): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ success: false, error: 'Method not allowed' }, { status: 405 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ success: false, error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = CreateAnswerReportSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        success: false,
        error: parsed.error.issues[0]?.message || 'Invalid report payload.',
        code: 'VALIDATION_ERROR',
      },
      { status: 400 }
    );
  }

  const { question, answer, reason, note } = parsed.data;
  const fingerprint = buildReportFingerprint(question, answer, reason);

  try {
    const existing = await prisma.answerReport.findUnique({
      where: { fingerprint },
      select: { id: true, status: true },
    });

    const report =
      existing ??
      (await prisma.answerReport.create({
        data: {
          question,
          answer,
          reason,
          note: note || null,
          fingerprint,
        },
        select: { id: true, status: true },
      }));

    if (!existing) {
      const now = new Date();
      const todayUtc = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
      );

      await prisma.aiStatsDaily
        .upsert({
          where: { date: todayUtc },
          create: { date: todayUtc, reported: 1 },
          update: { reported: { increment: 1 } },
        })
        .catch(() => undefined);
    }

    logEvent({
      level: 'info',
      event: 'ai_wrong_answer_reported',
      actorType: 'parent',
      actorId: context?.parentId,
      entityType: 'AnswerReport',
      entityId: report.id,
      outcome: 'success',
      details: { reason },
    });

    return Response.json({
      success: true,
      reportId: report.id,
      duplicate: Boolean(existing),
    });
  } catch (err) {
    logEvent({
      level: 'error',
      event: 'ai_wrong_answer_report_failed',
      actorType: 'parent',
      actorId: context?.parentId,
      outcome: 'failure',
      details: {
        error: err instanceof Error ? err.message : 'Unknown error',
      },
    });

    return Response.json(
      {
        success: false,
        error: 'Something went wrong. Please try again.',
      },
      { status: 500 }
    );
  }
}
