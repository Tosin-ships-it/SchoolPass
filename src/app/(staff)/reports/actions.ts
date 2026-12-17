'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { logEvent } from '@/lib/logging';

export async function markAnswerReportReviewedAction(
  reportId: string
): Promise<{ success: boolean; error?: string }> {
  const session = await getSession();
  if (!session || (session.role !== 'staff' && session.role !== 'admin')) {
    return { success: false, error: 'Unauthorized.' };
  }

  if (!reportId.trim()) {
    return { success: false, error: 'Invalid report ID.' };
  }

  try {
    await prisma.answerReport.update({
      where: { id: reportId },
      data: {
        status: 'REVIEWED',
        reviewedById: session.userId,
        reviewedAt: new Date(),
      },
    });

    logEvent({
      level: 'info',
      event: 'staff_answer_report_reviewed',
      actorType: session.role,
      actorId: session.userId,
      entityType: 'AnswerReport',
      entityId: reportId,
      outcome: 'success',
    });

    revalidatePath('/info');
    revalidatePath('/reports');
    revalidatePath('/dashboard');
    return { success: true };
  } catch {
    return { success: false, error: 'Failed to mark report as reviewed.' };
  }
}
