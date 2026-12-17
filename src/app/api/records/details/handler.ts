import 'server-only';
import { prisma as defaultPrisma } from '@/lib/db';
import { getSession, getParentStudentLinks } from '@/lib/auth';
import {
  buildParentAttendanceHistory,
  getAcademicCalendar,
  resolveActiveTermFromCalendar,
  type ParentAttendanceHistoryRow,
} from '@/lib/attendance';
import { computeStudentBalance, loadTermCalendarFromSettings } from '@/lib/payments/ledger';
import { logEvent } from '@/lib/logging';

export type StudentAttendanceRow = ParentAttendanceHistoryRow;

export interface StudentFeeHistoryRow {
  id: string;
  date: string;
  termLabel: string;
  kind: 'CHARGE' | 'ADJUSTMENT' | 'OFFLINE_PAYMENT' | 'ONLINE_PAYMENT';
  description: string;
  amount: string;
  reference?: string;
}

export interface StudentRecordDetails {
  studentId: string;
  studentName: string;
  studentNumber: string;
  className: string;
  enrollmentStatus: 'Active';
  attendance: {
    periodLabel: string;
    presentCount: number;
    absentCount: number;
    records: StudentAttendanceRow[];
  };
  fees: {
    isConfigured: boolean;
    totalOutstanding: string;
    earlierTermsArrears: string;
    currentTermBalance: string;
    currentTermName: string | null;
    history: StudentFeeHistoryRow[];
  };
}

export interface RecordsDetailsResponse {
  success: boolean;
  students?: StudentRecordDetails[];
  error?: string;
  code?: string;
}

function formatNairaAmount(value: number): string {
  return `₦${value.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function handleGetRecordsDetails(req: Request): Promise<Response> {
  try {
    const session = await getSession();
    if (!session || session.role !== 'parent') {
      return Response.json(
        {
          success: false,
          error: 'Authentication required. Parent access only.',
          code: 'UNAUTHORIZED',
        },
        { status: 401 }
      );
    }

    const activeLinks = await getParentStudentLinks(session.userId);
    const url = new URL(req.url);
    const requestedStudentId = url.searchParams.get('studentId')?.trim();

    if (requestedStudentId) {
      const hasLink = activeLinks.some((l) => l.studentId === requestedStudentId);
      if (!hasLink) {
        logEvent({
          level: 'warn',
          event: 'failed_parent_student_check',
          actorType: 'parent',
          actorId: session.userId,
          entityType: 'Student',
          entityId: requestedStudentId,
          outcome: 'failure',
        });
        return Response.json(
          {
            success: false,
            error: 'Access denied.',
            code: 'FORBIDDEN',
          },
          { status: 403 }
        );
      }
    }

    const targetLinks = requestedStudentId
      ? activeLinks.filter((l) => l.studentId === requestedStudentId)
      : activeLinks;

    if (targetLinks.length === 0) {
      return Response.json({ success: true, students: [] });
    }

    const [calendar, termCalendar] = await Promise.all([
      getAcademicCalendar().catch(() => null),
      loadTermCalendarFromSettings().catch(() => null),
    ]);

    const resolvedTerm = calendar ? resolveActiveTermFromCalendar(calendar) : null;
    const activeTermObj =
      calendar && resolvedTerm?.termId
        ? calendar.terms.find((t) => t.termId === resolvedTerm.termId) ?? null
        : null;

    const periodLabel = activeTermObj
      ? `${activeTermObj.name} (${calendar?.sessionYear ?? 'Current Session'})`
      : 'Current Term';

    const startedTermIds = new Set<string>();
    const termNameById = new Map<string, string>();
    const nowMs = Date.now();
    if (termCalendar) {
      for (const term of termCalendar.terms) {
        termNameById.set(term.termId, term.name ?? term.termId);
        const startMs =
          term.startDate instanceof Date
            ? term.startDate.getTime()
            : new Date(term.startDate).getTime();
        if (!Number.isNaN(startMs) && startMs <= nowMs) {
          startedTermIds.add(term.termId);
        }
      }
    }

    const students: StudentRecordDetails[] = await Promise.all(
      targetLinks.map(async (link) => {
        const [attendanceRows, feeEntries, payments] = await Promise.all([
          defaultPrisma.attendanceRecord
            .findMany({
              where: { studentId: link.studentId },
              orderBy: { date: 'desc' },
              select: {
                id: true,
                date: true,
                time: true,
                status: true,
                source: true,
              },
            })
            .catch(() => []),
          defaultPrisma.feeEntry
            .findMany({
              where: { studentId: link.studentId },
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                termId: true,
                type: true,
                amount: true,
                note: true,
                createdAt: true,
              },
            })
            .catch(() => []),
          defaultPrisma.payment
            .findMany({
              where: {
                studentId: link.studentId,
                status: { in: ['SUCCESSFUL', 'REFUNDED'] },
              },
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                amount: true,
                status: true,
                internalReference: true,
                verifiedAt: true,
                createdAt: true,
              },
            })
            .catch(() => []),
        ]);

        const attendanceSummary = buildParentAttendanceHistory({
          records: attendanceRows,
          terms: calendar?.terms ?? [],
          currentTermId: resolvedTerm?.termId ?? null,
        });

        let fees: StudentRecordDetails['fees'] = {
          isConfigured: false,
          totalOutstanding: '0.00',
          earlierTermsArrears: '0.00',
          currentTermBalance: '0.00',
          currentTermName: activeTermObj?.name ?? null,
          history: [],
        };

        try {
          const summary = await computeStudentBalance(link.studentId);
          const currentTermBreakdown = summary.termBreakdown.find(
            (t) => t.isCurrentTerm || t.termId === summary.currentTermId
          );

          const feeHistory: StudentFeeHistoryRow[] = [];

          for (const entry of feeEntries) {
            if (startedTermIds.size > 0 && !startedTermIds.has(entry.termId)) {
              continue;
            }
            const amt = Number(entry.amount);
            const termLabel = termNameById.get(entry.termId) ?? entry.termId;
            const description =
              entry.type === 'OFFLINE_PAYMENT'
                ? 'Payment recorded by the school'
                : entry.note?.trim() ||
                  (entry.type === 'ADJUSTMENT' ? 'Fee adjustment' : 'School fee charge');

            feeHistory.push({
              id: `entry-${entry.id}`,
              date: new Date(entry.createdAt).toISOString(),
              termLabel,
              kind: entry.type,
              description,
              amount: formatNairaAmount(Math.abs(amt)),
            });
          }

          for (const p of payments) {
            const amt = Number(p.amount);
            feeHistory.push({
              id: `pay-${p.id}`,
              date: new Date(p.verifiedAt ?? p.createdAt).toISOString(),
              termLabel: currentTermBreakdown?.termName ?? 'Online Payment',
              kind: 'ONLINE_PAYMENT',
              description:
                p.status === 'REFUNDED'
                  ? `Online payment refunded (${p.internalReference})`
                  : `Online payment via Flutterwave (${p.internalReference})`,
              amount: formatNairaAmount(amt),
              reference: p.internalReference,
            });
          }

          feeHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

          fees = {
            isConfigured: true,
            totalOutstanding: summary.totalOutstanding.toNumber().toFixed(2),
            earlierTermsArrears: summary.earlierTermsArrears.toNumber().toFixed(2),
            currentTermBalance: (currentTermBreakdown?.outstanding.toNumber() ?? 0).toFixed(2),
            currentTermName: currentTermBreakdown?.termName ?? activeTermObj?.name ?? null,
            history: feeHistory,
          };
        } catch {
          // Term calendar not configured yet
        }

        return {
          studentId: link.studentId,
          studentName: link.studentName,
          studentNumber: link.studentNumber ?? '',
          className: link.className ?? '',
          enrollmentStatus: 'Active',
          attendance: {
            periodLabel,
            presentCount: attendanceSummary.presentCount,
            absentCount: attendanceSummary.absentCount,
            records: attendanceSummary.records,
          },
          fees,
        };
      })
    );

    return Response.json({ success: true, students });
  } catch {
    return Response.json(
      {
        success: false,
        error: 'Something went wrong. Please try again.',
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}
