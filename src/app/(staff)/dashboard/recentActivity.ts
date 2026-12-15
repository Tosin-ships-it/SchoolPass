import { prisma } from '@/lib/db';

export type AdminActivityCategory =
  | 'STUDENT_NUMBER'
  | 'GUARDIAN_LINK'
  | 'PAYMENT'
  | 'ATTENDANCE'
  | 'GATE_CODE';

export type AdminActivityOutcome = 'success' | 'info' | 'warning' | 'error';

export interface AdminRecentActivityItem {
  id: string;
  category: AdminActivityCategory;
  title: string;
  detail: string;
  timestamp: string;
  formattedTimestamp: string;
  statusLabel: string;
  outcome: AdminActivityOutcome;
  href: string;
}

export interface BuildAdminActivityInput {
  intendingStudents?: ReadonlyArray<{
    id: string;
    studentNumber: string;
    name: string;
    intendedClass: string;
    createdAt: Date | string;
    registeredBy?: { name: string } | null;
  }>;
  students?: ReadonlyArray<{
    id: string;
    studentNumber: string;
    name: string;
    className: string;
    createdAt: Date | string;
  }>;
  approvedLinks?: ReadonlyArray<{
    id: string;
    reviewedAt?: Date | string | null;
    updatedAt?: Date | string;
    createdAt: Date | string;
    parent?: { name: string } | null;
    student?: { name: string; studentNumber: string } | null;
    reviewedByStaff?: { name: string } | null;
  }>;
  payments?: ReadonlyArray<{
    id: string;
    amount: { toString(): string } | number | string;
    status: string;
    internalReference?: string;
    createdAt: Date | string;
    verifiedAt?: Date | string | null;
    student?: { name: string; studentNumber: string } | null;
  }>;
  offlinePayments?: ReadonlyArray<{
    id: string;
    amount: { toString(): string } | number | string;
    createdAt: Date | string;
    student?: { name: string; studentNumber: string } | null;
    createdByStaff?: { name: string } | null;
  }>;
  attendanceRecords?: ReadonlyArray<{
    id: string;
    date: Date | string;
    status: string;
    source: string;
    createdAt: Date | string;
    student?: { name: string; studentNumber?: string } | null;
    recordedByStaff?: { name: string } | null;
  }>;
  arrivalCodes?: ReadonlyArray<{
    id: string;
    date: Date | string;
    createdAt: Date | string;
    expiresAt?: Date | string;
  }>;
  gateCodeError?: {
    timestamp: string;
    message: string;
  } | null;
  limit?: number;
}

const LAGOS_TIMEZONE = 'Africa/Lagos';

const ngnFormatter = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function toDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatLagosDateTime(d: Date): string {
  const datePart = d.toLocaleDateString('en-GB', {
    timeZone: LAGOS_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-US', {
    timeZone: LAGOS_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart} · ${timePart}`;
}

function formatUtcDateLabel(d: Date): string {
  return d.toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function buildAdminRecentActivity(
  input: BuildAdminActivityInput
): AdminRecentActivityItem[] {
  const items: Array<AdminRecentActivityItem & { sortMs: number }> = [];
  const seenStudentNumbers = new Set<string>();

  // 1. New student numbers generated (IntendingStudent intake + direct Student enrollments)
  for (const intake of input.intendingStudents ?? []) {
    const dt = toDate(intake.createdAt);
    if (!dt) continue;
    seenStudentNumbers.add(intake.studentNumber);
    const byText = intake.registeredBy?.name
      ? ` · by ${intake.registeredBy.name}`
      : '';
    items.push({
      id: `intake-${intake.id}`,
      category: 'STUDENT_NUMBER',
      title: 'New Student Number Generated',
      detail: `${intake.name} (${intake.studentNumber}) · ${intake.intendedClass}${byText}`,
      timestamp: dt.toISOString(),
      formattedTimestamp: formatLagosDateTime(dt),
      statusLabel: 'Generated',
      outcome: 'info',
      href: '/students',
      sortMs: dt.getTime(),
    });
  }

  for (const student of input.students ?? []) {
    if (seenStudentNumbers.has(student.studentNumber)) continue;
    const dt = toDate(student.createdAt);
    if (!dt) continue;
    seenStudentNumbers.add(student.studentNumber);
    items.push({
      id: `student-${student.id}`,
      category: 'STUDENT_NUMBER',
      title: 'New Student Enrolled',
      detail: `${student.name} (${student.studentNumber}) · ${student.className}`,
      timestamp: dt.toISOString(),
      formattedTimestamp: formatLagosDateTime(dt),
      statusLabel: 'Enrolled',
      outcome: 'info',
      href: '/students',
      sortMs: dt.getTime(),
    });
  }

  // 2. Guardian links approved
  for (const link of input.approvedLinks ?? []) {
    const dt = toDate(link.reviewedAt ?? link.updatedAt ?? link.createdAt);
    if (!dt) continue;
    const parentName = link.parent?.name || 'Parent';
    const studentName = link.student?.name || 'Student';
    const studentNum = link.student?.studentNumber
      ? ` (${link.student.studentNumber})`
      : '';
    const byText = link.reviewedByStaff?.name
      ? ` · approved by ${link.reviewedByStaff.name}`
      : '';
    items.push({
      id: `link-${link.id}`,
      category: 'GUARDIAN_LINK',
      title: 'Guardian Link Approved',
      detail: `${parentName} linked to ${studentName}${studentNum}${byText}`,
      timestamp: dt.toISOString(),
      formattedTimestamp: formatLagosDateTime(dt),
      statusLabel: 'Approved',
      outcome: 'success',
      href: '/guardian-links',
      sortMs: dt.getTime(),
    });
  }

  // 3. Payments recorded (online verified + offline recorded)
  for (const pay of input.payments ?? []) {
    const dt = toDate(pay.verifiedAt ?? pay.createdAt);
    if (!dt) continue;
    const amountNum = Number(pay.amount);
    const amountText = Number.isFinite(amountNum)
      ? ngnFormatter.format(amountNum)
      : '₦0';
    const studentName = pay.student?.name || 'Student';
    const refText = pay.internalReference ? ` · Ref: ${pay.internalReference}` : '';

    const isRefunded = pay.status === 'REFUNDED';
    const isFailed = pay.status === 'FAILED';

    items.push({
      id: `payment-${pay.id}`,
      category: 'PAYMENT',
      title: isRefunded
        ? 'Online Payment Refunded'
        : isFailed
        ? 'Online Payment Failed'
        : 'Online Payment Recorded',
      detail: `${studentName} · ${amountText}${refText}`,
      timestamp: dt.toISOString(),
      formattedTimestamp: formatLagosDateTime(dt),
      statusLabel: isRefunded ? 'Refunded' : isFailed ? 'Failed' : 'Paid',
      outcome: isFailed ? 'error' : isRefunded ? 'warning' : 'success',
      href: '/payments',
      sortMs: dt.getTime(),
    });
  }

  for (const entry of input.offlinePayments ?? []) {
    const dt = toDate(entry.createdAt);
    if (!dt) continue;
    const amountNum = Number(entry.amount);
    const amountText = Number.isFinite(amountNum)
      ? ngnFormatter.format(amountNum)
      : '₦0';
    const studentName = entry.student?.name || 'Student';
    const byText = entry.createdByStaff?.name
      ? ` · recorded by ${entry.createdByStaff.name}`
      : '';
    items.push({
      id: `offline-${entry.id}`,
      category: 'PAYMENT',
      title: 'Offline Payment Recorded',
      detail: `${studentName} · ${amountText}${byText}`,
      timestamp: dt.toISOString(),
      formattedTimestamp: formatLagosDateTime(dt),
      statusLabel: 'Recorded',
      outcome: 'success',
      href: '/payments',
      sortMs: dt.getTime(),
    });
  }

  // 4. Attendance activity (Staff roll call & Parent arrival confirmations)
  for (const att of input.attendanceRecords ?? []) {
    const dt = toDate(att.createdAt);
    if (!dt) continue;
    const studentName = att.student?.name || 'Student';
    const rollDate = toDate(att.date);
    const dateLabel = rollDate ? formatUtcDateLabel(rollDate) : '';
    const isStaff = att.source === 'STAFF';
    const statusText = att.status === 'PRESENT' ? 'Present' : 'Absent';
    const actorSuffix =
      isStaff && att.recordedByStaff?.name
        ? ` · by ${att.recordedByStaff.name}`
        : !isStaff
        ? ' · Parent confirmation'
        : '';

    items.push({
      id: `att-${att.id}`,
      category: 'ATTENDANCE',
      title: isStaff ? 'Attendance Recorded' : 'Gate Arrival Confirmed',
      detail: `${studentName}${dateLabel ? ` · ${dateLabel}` : ''}${actorSuffix}`,
      timestamp: dt.toISOString(),
      formattedTimestamp: formatLagosDateTime(dt),
      statusLabel: statusText,
      outcome: att.status === 'PRESENT' ? 'success' : 'warning',
      href: '/attendance',
      sortMs: dt.getTime(),
    });
  }

  // 5. Gate code generation success & errors
  for (const code of input.arrivalCodes ?? []) {
    const dt = toDate(code.createdAt);
    if (!dt) continue;
    const codeDate = toDate(code.date);
    const dayLabel = codeDate ? formatUtcDateLabel(codeDate) : formatLagosDateTime(dt);
    items.push({
      id: `gate-code-${code.id}`,
      category: 'GATE_CODE',
      title: 'Gate Code Generated',
      detail: `Daily gate QR & manual pass active for ${dayLabel}`,
      timestamp: dt.toISOString(),
      formattedTimestamp: formatLagosDateTime(dt),
      statusLabel: 'Success',
      outcome: 'success',
      href: '/arrival-code',
      sortMs: dt.getTime(),
    });
  }

  if (input.gateCodeError) {
    const errDt = toDate(input.gateCodeError.timestamp);
    if (errDt) {
      items.push({
        id: `gate-code-err-${errDt.getTime()}`,
        category: 'GATE_CODE',
        title: 'Gate Code Generation Error',
        detail: input.gateCodeError.message || 'Unable to generate daily arrival gate code.',
        timestamp: errDt.toISOString(),
        formattedTimestamp: formatLagosDateTime(errDt),
        statusLabel: 'Error',
        outcome: 'error',
        href: '/arrival-code',
        sortMs: errDt.getTime(),
      });
    }
  }

  const limit = input.limit ?? 50;
  return items
    .sort((a, b) => b.sortMs - a.sortMs)
    .slice(0, limit)
    .map(
      ({
        id,
        category,
        title,
        detail,
        timestamp,
        formattedTimestamp,
        statusLabel,
        outcome,
        href,
      }) => ({
        id,
        category,
        title,
        detail,
        timestamp,
        formattedTimestamp,
        statusLabel,
        outcome,
        href,
      })
    );
}

export const ADMIN_ACTIVITY_PAGE_SIZE = 10;

export interface PaginatedActivityResult {
  pageItems: AdminRecentActivityItem[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  startItem: number;
  endItem: number;
}

export function paginateAdminActivity(
  items: readonly AdminRecentActivityItem[],
  requestedPage: number = 1,
  pageSize: number = ADMIN_ACTIVITY_PAGE_SIZE
): PaginatedActivityResult {
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const currentPage = Math.min(Math.max(1, Math.floor(requestedPage || 1)), totalPages);

  if (totalItems === 0) {
    return {
      pageItems: [],
      currentPage: 1,
      totalPages: 1,
      totalItems: 0,
      startItem: 0,
      endItem: 0,
    };
  }

  const startIndex = (currentPage - 1) * safePageSize;
  const pageItems = items.slice(startIndex, startIndex + safePageSize);

  return {
    pageItems,
    currentPage,
    totalPages,
    totalItems,
    startItem: startIndex + 1,
    endItem: startIndex + pageItems.length,
  };
}

/**
 * Queries real recent administrative activity across the 5 operational areas.
 */
export async function loadAdminRecentActivity(
  limit: number = 50
): Promise<AdminRecentActivityItem[]> {
  let gateCodeQueryError: { timestamp: string; message: string } | null = null;
  const perSourceTake = 25;

  const [
    intendingStudents,
    students,
    approvedLinks,
    payments,
    offlinePayments,
    attendanceRecords,
    arrivalCodes,
    gateCodeErrorSetting,
  ] = await Promise.all([
    prisma.intendingStudent
      .findMany({
        take: perSourceTake,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          studentNumber: true,
          name: true,
          intendedClass: true,
          createdAt: true,
          registeredBy: { select: { name: true } },
        },
      })
      .catch(() => []),
    prisma.student
      .findMany({
        where: { leftAt: null },
        take: perSourceTake,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          studentNumber: true,
          name: true,
          className: true,
          createdAt: true,
        },
      })
      .catch(() => []),
    prisma.studentLinkRequest
      .findMany({
        where: { status: 'APPROVED' },
        take: perSourceTake,
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          reviewedAt: true,
          updatedAt: true,
          createdAt: true,
          parent: { select: { name: true } },
          student: { select: { name: true, studentNumber: true } },
          reviewedByStaff: { select: { name: true } },
        },
      })
      .catch(() => []),
    prisma.payment
      .findMany({
        where: { status: { in: ['SUCCESSFUL', 'FAILED', 'REFUNDED'] } },
        take: perSourceTake,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          amount: true,
          status: true,
          internalReference: true,
          createdAt: true,
          verifiedAt: true,
          student: { select: { name: true, studentNumber: true } },
        },
      })
      .catch(() => []),
    prisma.feeEntry
      .findMany({
        where: { type: 'OFFLINE_PAYMENT' },
        take: perSourceTake,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          amount: true,
          createdAt: true,
          student: { select: { name: true, studentNumber: true } },
          createdByStaff: { select: { name: true } },
        },
      })
      .catch(() => []),
    prisma.attendanceRecord
      .findMany({
        take: perSourceTake,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          date: true,
          status: true,
          source: true,
          createdAt: true,
          student: { select: { name: true, studentNumber: true } },
          recordedByStaff: { select: { name: true } },
        },
      })
      .catch(() => []),
    prisma.arrivalCode
      .findMany({
        take: perSourceTake,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          date: true,
          createdAt: true,
          expiresAt: true,
        },
      })
      .catch(() => {
        gateCodeQueryError = {
          timestamp: new Date().toISOString(),
          message: 'Unable to retrieve daily gate arrival code status.',
        };
        return [];
      }),
    prisma.schoolSetting
      .findUnique({
        where: { key: 'arrival_code_last_error' },
        select: { value: true, updatedAt: true },
      })
      .catch(() => null),
  ]);

  let parsedGateError: { timestamp: string; message: string } | null = gateCodeQueryError;
  if (!parsedGateError && gateCodeErrorSetting?.value) {
    try {
      const parsed = JSON.parse(gateCodeErrorSetting.value);
      if (parsed && typeof parsed.message === 'string' && typeof parsed.timestamp === 'string') {
        const latestCodeCreatedAt = arrivalCodes[0]?.createdAt
          ? new Date(arrivalCodes[0].createdAt).getTime()
          : 0;
        const errTime = new Date(parsed.timestamp).getTime();
        // Only surface error if it occurred more recently than the latest successful code generation
        if (!Number.isNaN(errTime) && errTime >= latestCodeCreatedAt) {
          parsedGateError = {
            timestamp: parsed.timestamp,
            message: parsed.message,
          };
        }
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  return buildAdminRecentActivity({
    intendingStudents,
    students,
    approvedLinks,
    payments,
    offlinePayments,
    attendanceRecords,
    arrivalCodes,
    gateCodeError: parsedGateError,
    limit,
  });
}

export interface BuildFrontDeskActivityInput {
  intendingStudents?: ReadonlyArray<{
    id: string;
    studentNumber: string;
    name: string;
    intendedClass: string;
    createdAt: Date | string;
    registeredBy?: { name: string } | null;
  }>;
  linkRequests?: ReadonlyArray<{
    id: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    reviewedAt?: Date | string | null;
    updatedAt?: Date | string;
    createdAt: Date | string;
    parent?: { name: string } | null;
    student?: { name: string; studentNumber: string } | null;
    reviewedByStaff?: { name: string } | null;
  }>;
  arrivalConfirmations?: ReadonlyArray<{
    id: string;
    date: Date | string;
    time: Date | string;
    method: 'QR' | 'MANUAL_CODE';
    status: string;
    createdAt: Date | string;
    student?: { name: string; studentNumber: string } | null;
    parent?: { name: string } | null;
  }>;
  limit?: number;
}

/**
 * Builds Front Desk-permitted recent activity items sorted newest first.
 * Excludes payment amounts, fee ledger entries, and classroom attendance records.
 */
export function buildFrontDeskRecentActivity(
  input: BuildFrontDeskActivityInput
): AdminRecentActivityItem[] {
  const items: Array<AdminRecentActivityItem & { sortMs: number }> = [];

  for (const intake of input.intendingStudents ?? []) {
    const dt = toDate(intake.createdAt);
    if (!dt) continue;
    const byText = intake.registeredBy?.name ? ` · by ${intake.registeredBy.name}` : '';
    items.push({
      id: `fd-intake-${intake.id}`,
      category: 'STUDENT_NUMBER',
      title: 'Student Registered',
      detail: `${intake.name} (${intake.studentNumber}) · ${intake.intendedClass}${byText}`,
      timestamp: dt.toISOString(),
      formattedTimestamp: formatLagosDateTime(dt),
      statusLabel: 'Generated',
      outcome: 'info',
      href: '/students',
      sortMs: dt.getTime(),
    });
  }

  for (const req of input.linkRequests ?? []) {
    const parentName = req.parent?.name || 'Guardian';
    const studentName = req.student?.name || 'Student';
    const studentNum = req.student?.studentNumber ? ` (${req.student.studentNumber})` : '';

    if (req.status === 'APPROVED') {
      const dt = toDate(req.reviewedAt ?? req.updatedAt ?? req.createdAt);
      if (!dt) continue;
      const byText = req.reviewedByStaff?.name ? ` · approved by ${req.reviewedByStaff.name}` : '';
      items.push({
        id: `fd-link-approved-${req.id}`,
        category: 'GUARDIAN_LINK',
        title: 'Guardian Link Approved',
        detail: `${parentName} linked to ${studentName}${studentNum}${byText}`,
        timestamp: dt.toISOString(),
        formattedTimestamp: formatLagosDateTime(dt),
        statusLabel: 'Approved',
        outcome: 'success',
        href: '/guardian-links',
        sortMs: dt.getTime(),
      });
    } else if (req.status === 'PENDING') {
      const dt = toDate(req.createdAt);
      if (!dt) continue;
      items.push({
        id: `fd-link-req-${req.id}`,
        category: 'GUARDIAN_LINK',
        title: 'Guardian Link Requested',
        detail: `${parentName} requested link to ${studentName}${studentNum}`,
        timestamp: dt.toISOString(),
        formattedTimestamp: formatLagosDateTime(dt),
        statusLabel: 'Pending',
        outcome: 'warning',
        href: '/guardian-links',
        sortMs: dt.getTime(),
      });
    }
  }

  for (const arrival of input.arrivalConfirmations ?? []) {
    if (arrival.status && arrival.status !== 'CONFIRMED') continue;
    const dt = toDate(arrival.time ?? arrival.createdAt);
    if (!dt) continue;
    const studentName = arrival.student?.name || 'Student';
    const studentNum = arrival.student?.studentNumber ? ` (${arrival.student.studentNumber})` : '';
    const guardianName = arrival.parent?.name ? ` · via ${arrival.parent.name}` : '';
    const methodLabel = arrival.method === 'MANUAL_CODE' ? 'Manual code' : 'QR pass';
    items.push({
      id: `fd-arrival-${arrival.id}`,
      category: 'ATTENDANCE',
      title: 'Gate Arrival Confirmed',
      detail: `${studentName}${studentNum}${guardianName} · ${methodLabel}`,
      timestamp: dt.toISOString(),
      formattedTimestamp: formatLagosDateTime(dt),
      statusLabel: 'Confirmed',
      outcome: 'success',
      href: '/arrival-code',
      sortMs: dt.getTime(),
    });
  }

  const limit = input.limit ?? 30;
  return items
    .sort((a, b) => b.sortMs - a.sortMs)
    .slice(0, limit)
    .map(
      ({
        id,
        category,
        title,
        detail,
        timestamp,
        formattedTimestamp,
        statusLabel,
        outcome,
        href,
      }) => ({
        id,
        category,
        title,
        detail,
        timestamp,
        formattedTimestamp,
        statusLabel,
        outcome,
        href,
      })
    );
}

/**
 * Queries real recent Front Desk activity permitted for Front Desk staff.
 */
export async function loadFrontDeskRecentActivity(
  limit: number = 30
): Promise<AdminRecentActivityItem[]> {
  const perSourceTake = 20;

  const [intendingStudents, linkRequests, arrivalConfirmations] = await Promise.all([
    prisma.intendingStudent
      .findMany({
        take: perSourceTake,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          studentNumber: true,
          name: true,
          intendedClass: true,
          createdAt: true,
          registeredBy: { select: { name: true } },
        },
      })
      .catch(() => []),
    prisma.studentLinkRequest
      .findMany({
        where: { status: { in: ['PENDING', 'APPROVED'] } },
        take: perSourceTake,
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          status: true,
          reviewedAt: true,
          updatedAt: true,
          createdAt: true,
          parent: { select: { name: true } },
          student: { select: { name: true, studentNumber: true } },
          reviewedByStaff: { select: { name: true } },
        },
      })
      .catch(() => []),
    prisma.arrivalConfirmation
      .findMany({
        where: { status: 'CONFIRMED' },
        take: perSourceTake,
        orderBy: { time: 'desc' },
        select: {
          id: true,
          date: true,
          time: true,
          method: true,
          status: true,
          createdAt: true,
          student: { select: { name: true, studentNumber: true } },
          parent: { select: { name: true } },
        },
      })
      .catch(() => []),
  ]);

  return buildFrontDeskRecentActivity({
    intendingStudents,
    linkRequests,
    arrivalConfirmations,
    limit,
  });
}

export interface BuildTeachingStaffActivityInput {
  attendanceRecords?: BuildAdminActivityInput['attendanceRecords'];
  linkRequests?: BuildFrontDeskActivityInput['linkRequests'];
  arrivalConfirmations?: BuildFrontDeskActivityInput['arrivalConfirmations'];
  arrivalCodes?: BuildAdminActivityInput['arrivalCodes'];
  limit?: number;
}

/**
 * Builds Teaching Staff-permitted recent activity items sorted newest first.
 * Excludes student intake numbers and financial/payment records.
 */
export function buildTeachingStaffRecentActivity(
  input: BuildTeachingStaffActivityInput
): AdminRecentActivityItem[] {
  const items: Array<AdminRecentActivityItem & { sortMs: number }> = [];

  for (const att of input.attendanceRecords ?? []) {
    const dt = toDate(att.createdAt);
    if (!dt) continue;
    const studentName = att.student?.name || 'Student';
    const rollDate = toDate(att.date);
    const dateLabel = rollDate ? formatUtcDateLabel(rollDate) : '';
    const isStaff = att.source === 'STAFF';
    const statusText = att.status === 'PRESENT' ? 'Present' : 'Absent';
    const actorSuffix =
      isStaff && att.recordedByStaff?.name
        ? ` · by ${att.recordedByStaff.name}`
        : !isStaff
        ? ' · Parent confirmation'
        : '';

    items.push({
      id: `ts-att-${att.id}`,
      category: 'ATTENDANCE',
      title: isStaff ? 'Attendance Recorded' : 'Gate Arrival Confirmed',
      detail: `${studentName}${dateLabel ? ` · ${dateLabel}` : ''}${actorSuffix}`,
      timestamp: dt.toISOString(),
      formattedTimestamp: formatLagosDateTime(dt),
      statusLabel: statusText,
      outcome: att.status === 'PRESENT' ? 'success' : 'warning',
      href: '/attendance',
      sortMs: dt.getTime(),
    });
  }

  for (const req of input.linkRequests ?? []) {
    const parentName = req.parent?.name || 'Guardian';
    const studentName = req.student?.name || 'Student';
    const studentNum = req.student?.studentNumber ? ` (${req.student.studentNumber})` : '';

    if (req.status === 'APPROVED') {
      const dt = toDate(req.reviewedAt ?? req.updatedAt ?? req.createdAt);
      if (!dt) continue;
      const byText = req.reviewedByStaff?.name ? ` · by ${req.reviewedByStaff.name}` : '';
      items.push({
        id: `ts-link-approved-${req.id}`,
        category: 'GUARDIAN_LINK',
        title: 'Guardian Link Approved',
        detail: `${parentName} linked to ${studentName}${studentNum}${byText}`,
        timestamp: dt.toISOString(),
        formattedTimestamp: formatLagosDateTime(dt),
        statusLabel: 'Approved',
        outcome: 'success',
        href: '/guardian-links',
        sortMs: dt.getTime(),
      });
    } else if (req.status === 'PENDING') {
      const dt = toDate(req.createdAt);
      if (!dt) continue;
      items.push({
        id: `ts-link-pending-${req.id}`,
        category: 'GUARDIAN_LINK',
        title: 'Guardian Link Requested',
        detail: `${parentName} requested link to ${studentName}${studentNum}`,
        timestamp: dt.toISOString(),
        formattedTimestamp: formatLagosDateTime(dt),
        statusLabel: 'Pending',
        outcome: 'warning',
        href: '/guardian-links',
        sortMs: dt.getTime(),
      });
    }
  }

  for (const arrival of input.arrivalConfirmations ?? []) {
    if (arrival.status !== 'CONFIRMED') continue;
    const dt = toDate(arrival.time ?? arrival.createdAt);
    if (!dt) continue;
    const studentName = arrival.student?.name || 'Student';
    const studentNum = arrival.student?.studentNumber ? ` (${arrival.student.studentNumber})` : '';
    const parentName = arrival.parent?.name ? ` · by ${arrival.parent.name}` : '';
    const methodText = arrival.method === 'QR' ? 'QR pass' : '6-digit code';

    items.push({
      id: `ts-arrival-${arrival.id}`,
      category: 'GATE_CODE',
      title: 'Gate Arrival Confirmed',
      detail: `${studentName}${studentNum}${parentName} · ${methodText}`,
      timestamp: dt.toISOString(),
      formattedTimestamp: formatLagosDateTime(dt),
      statusLabel: 'Confirmed',
      outcome: 'success',
      href: '/arrival-code',
      sortMs: dt.getTime(),
    });
  }

  for (const code of input.arrivalCodes ?? []) {
    const dt = toDate(code.createdAt);
    if (!dt) continue;
    const codeDate = toDate(code.date);
    const dayLabel = codeDate ? formatUtcDateLabel(codeDate) : formatLagosDateTime(dt);
    items.push({
      id: `ts-gate-code-${code.id}`,
      category: 'GATE_CODE',
      title: 'Gate Code Generated',
      detail: `Daily gate QR & manual pass active for ${dayLabel}`,
      timestamp: dt.toISOString(),
      formattedTimestamp: formatLagosDateTime(dt),
      statusLabel: 'Success',
      outcome: 'success',
      href: '/arrival-code',
      sortMs: dt.getTime(),
    });
  }

  const limit = input.limit ?? 30;
  return items
    .sort((a, b) => b.sortMs - a.sortMs)
    .slice(0, limit)
    .map(
      ({
        id,
        category,
        title,
        detail,
        timestamp,
        formattedTimestamp,
        statusLabel,
        outcome,
        href,
      }) => ({
        id,
        category,
        title,
        detail,
        timestamp,
        formattedTimestamp,
        statusLabel,
        outcome,
        href,
      })
    );
}

export async function loadTeachingStaffRecentActivity(
  limit: number = 30
): Promise<AdminRecentActivityItem[]> {
  const perSourceTake = 15;

  const [attendanceRecords, linkRequests, arrivalConfirmations, arrivalCodes] = await Promise.all([
    prisma.attendanceRecord
      .findMany({
        take: perSourceTake,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          date: true,
          status: true,
          source: true,
          createdAt: true,
          student: { select: { name: true } },
          recordedByStaff: { select: { name: true } },
        },
      })
      .catch(() => []),
    prisma.studentLinkRequest
      .findMany({
        where: { status: { in: ['PENDING', 'APPROVED'] } },
        take: perSourceTake,
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          status: true,
          reviewedAt: true,
          updatedAt: true,
          createdAt: true,
          parent: { select: { name: true } },
          student: { select: { name: true, studentNumber: true } },
          reviewedByStaff: { select: { name: true } },
        },
      })
      .catch(() => []),
    prisma.arrivalConfirmation
      .findMany({
        where: { status: 'CONFIRMED' },
        take: perSourceTake,
        orderBy: { time: 'desc' },
        select: {
          id: true,
          date: true,
          time: true,
          method: true,
          status: true,
          createdAt: true,
          student: { select: { name: true, studentNumber: true } },
          parent: { select: { name: true } },
        },
      })
      .catch(() => []),
    prisma.arrivalCode
      .findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          date: true,
          createdAt: true,
        },
      })
      .catch(() => []),
  ]);

  return buildTeachingStaffRecentActivity({
    attendanceRecords,
    linkRequests,
    arrivalConfirmations,
    arrivalCodes,
    limit,
  });
}
