import type { FeeDirectoryResult } from '@/lib/payments/offline';

export interface ArrivalConfirmationSummaryInput {
  date: Date | string;
  status?: string;
}

export interface DashboardStudentArrivalInput {
  id: string;
  leftAt?: Date | string | null;
  arrivalConfirmations?: readonly ArrivalConfirmationSummaryInput[];
}

export interface AdminOverviewMetrics {
  enrolledCount: number;
  todayArrivedCount: number;
  feeStatsReady: boolean;
  feeCollectionsTotal: number;
  outstandingFeesTotal: number;
  studentsWithOutstandingCount: number;
}

const ngnFormatter = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatNgnAmount(amount: number): string {
  return ngnFormatter.format(amount);
}

/**
 * Computes Admin Dashboard Operational Overview metrics from authoritative sources:
 * - Today's Gate Arrivals: confirmed ArrivalConfirmation rows for today's calendar date (never AttendanceRecord).
 * - Fee Collections & Outstanding Fees: current-term figures from the authoritative payment ledger directory.
 */
export function computeAdminOverviewMetrics(input: {
  activeStudents: readonly DashboardStudentArrivalInput[];
  todayDateUtcMs: number;
  feeDirectory: FeeDirectoryResult | null;
  isCurrentTermConfigured: boolean;
}): AdminOverviewMetrics {
  const enrolledCount = input.activeStudents.length;

  // Count each active student's confirmed gate arrival at most once for today
  const arrivedStudentIds = new Set<string>();
  for (const student of input.activeStudents) {
    if (student.leftAt) continue;
    const confirmations = student.arrivalConfirmations ?? [];
    const arrivedToday = confirmations.some((c) => {
      if (c.status && c.status !== 'CONFIRMED') return false;
      const dt = c.date instanceof Date ? c.date : new Date(c.date);
      return !Number.isNaN(dt.getTime()) && dt.getTime() === input.todayDateUtcMs;
    });
    if (arrivedToday) {
      arrivedStudentIds.add(student.id);
    }
  }

  const feeStatsReady = Boolean(
    input.isCurrentTermConfigured &&
      input.feeDirectory &&
      !input.feeDirectory.error
  );

  let feeCollectionsTotal = 0;
  let outstandingFeesTotal = 0;
  let studentsWithOutstandingCount = 0;

  if (feeStatsReady && input.feeDirectory) {
    for (const student of input.feeDirectory.students) {
      if (!student.summary) continue;
      const currentTerm = student.summary.termBreakdown.find((t) => t.isCurrentTerm);
      const paidForTerm = currentTerm ? Number(currentTerm.paid) : 0;
      const outstandingForTerm = currentTerm
        ? Number(currentTerm.outstanding)
        : Number(student.summary.currentTermBalance);

      if (Number.isFinite(paidForTerm) && paidForTerm > 0) {
        feeCollectionsTotal += paidForTerm;
      }

      if (Number.isFinite(outstandingForTerm) && outstandingForTerm > 0) {
        outstandingFeesTotal += outstandingForTerm;
        studentsWithOutstandingCount += 1;
      }
    }
  }

  return {
    enrolledCount,
    todayArrivedCount: arrivedStudentIds.size,
    feeStatsReady,
    feeCollectionsTotal: Math.round(feeCollectionsTotal * 100) / 100,
    outstandingFeesTotal: Math.round(outstandingFeesTotal * 100) / 100,
    studentsWithOutstandingCount,
  };
}

export interface FrontDeskOverviewMetrics {
  prospectiveStudentsCount: number;
  pendingGuardianLinksCount: number;
  todaysGateArrivalsCount: number;
  todaysStudentIntakeCount: number;
}

const LAGOS_OFFSET_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Computes Front Desk Dashboard Operational Overview metrics from authoritative sources:
 * - Prospective Students: IntendingStudent records not yet enrolled in Student.
 * - Pending Guardian Links: PENDING StudentLinkRequest count.
 * - Today's Gate Arrivals: unique students with CONFIRMED ArrivalConfirmation records today (never AttendanceRecord).
 * - Today's Student Intake: IntendingStudent records created during today's Africa/Lagos calendar day.
 */
export function computeFrontDeskOverviewMetrics(input: {
  intendingStudents: ReadonlyArray<{ studentNumber: string; createdAt: Date | string }>;
  enrolledStudentNumbers: ReadonlySet<string>;
  pendingLinksCount: number;
  todayArrivalConfirmations: ReadonlyArray<{ studentId: string; status?: string }>;
  todayDateUtcMs: number;
}): FrontDeskOverviewMetrics {
  const prospectiveStudentsCount = input.intendingStudents.filter(
    (it) => !input.enrolledStudentNumbers.has(it.studentNumber)
  ).length;

  const lagosDayStartMs = input.todayDateUtcMs - LAGOS_OFFSET_MS;
  const lagosDayEndMs = lagosDayStartMs + DAY_MS;

  let todaysStudentIntakeCount = 0;
  for (const it of input.intendingStudents) {
    const dt = it.createdAt instanceof Date ? it.createdAt : new Date(it.createdAt);
    const ms = dt.getTime();
    if (!Number.isNaN(ms) && ms >= lagosDayStartMs && ms < lagosDayEndMs) {
      todaysStudentIntakeCount += 1;
    }
  }

  const arrivedStudentIds = new Set<string>();
  for (const conf of input.todayArrivalConfirmations) {
    if (conf.status && conf.status !== 'CONFIRMED') continue;
    arrivedStudentIds.add(conf.studentId);
  }

  return {
    prospectiveStudentsCount,
    pendingGuardianLinksCount: input.pendingLinksCount,
    todaysGateArrivalsCount: arrivedStudentIds.size,
    todaysStudentIntakeCount,
  };
}
