import 'server-only';
import { prisma } from '@/lib/db';
import { logEvent } from '@/lib/logging';
import {
  isSchoolDayWithSettings,
  loadArrivalScheduleSettings,
} from '@/lib/arrival/checkinService';

const LAGOS_TIMEZONE = 'Africa/Lagos';

export type AttendanceMarkStatus = 'PRESENT' | 'ABSENT';
export type AttendanceRecordSource = 'STAFF' | 'PARENT_CONFIRMATION';

export interface AttendanceSheetRow {
  studentId: string;
  studentNumber: string;
  studentName: string;
  className: string;
  status: AttendanceMarkStatus;
  source: AttendanceRecordSource | null;
  parentConfirmedTime: string | null;
  recordedByStaffName: string | null;
}

export interface AttendanceSheetResult {
  dateIso: string;
  formattedDate: string;
  isSchoolDay: boolean;
  isFutureDate: boolean;
  classes: string[];
  rows: AttendanceSheetRow[];
  counts: {
    total: number;
    present: number;
    absent: number;
  };
}

export interface RecordAttendanceResult {
  success: boolean;
  updatedCount?: number;
  error?: string;
}

function formatLagosTime(d: Date): string {
  return d.toLocaleTimeString('en-US', {
    timeZone: LAGOS_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function getLagosTodayIso(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: LAGOS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.formatToParts(now);
  const year = parts.find((p) => p.type === 'year')!.value;
  const month = parts.find((p) => p.type === 'month')!.value;
  const day = parts.find((p) => p.type === 'day')!.value;
  return `${year}-${month}-${day}`;
}

export function parseAttendanceDateUtc(
  requestedDateIso?: string,
  now: Date = new Date()
): {
  valid: boolean;
  dateIso: string;
  dateUtc: Date;
  isFutureDate: boolean;
  isSchoolDay: boolean;
  formattedDate: string;
} {
  const todayIso = getLagosTodayIso(now);
  const candidate =
    requestedDateIso && requestedDateIso.trim()
      ? requestedDateIso.trim()
      : todayIso;

  const match = candidate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    const [ty, tm, td] = todayIso.split('-').map(Number);
    const fallbackDate = new Date(Date.UTC(ty, tm - 1, td, 0, 0, 0, 0));
    return {
      valid: false,
      dateIso: todayIso,
      dateUtc: fallbackDate,
      isFutureDate: false,
      isSchoolDay: isWeekdayUtc(fallbackDate),
      formattedDate: formatUtcDateDisplay(fallbackDate),
    };
  }

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);
  const dateUtc = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));

  // Reject impossible calendar dates like 2026-02-31
  if (
    Number.isNaN(dateUtc.getTime()) ||
    dateUtc.getUTCFullYear() !== year ||
    dateUtc.getUTCMonth() !== month - 1 ||
    dateUtc.getUTCDate() !== day
  ) {
    const [ty, tm, td] = todayIso.split('-').map(Number);
    const fallbackDate = new Date(Date.UTC(ty, tm - 1, td, 0, 0, 0, 0));
    return {
      valid: false,
      dateIso: todayIso,
      dateUtc: fallbackDate,
      isFutureDate: false,
      isSchoolDay: isWeekdayUtc(fallbackDate),
      formattedDate: formatUtcDateDisplay(fallbackDate),
    };
  }

  return {
    valid: true,
    dateIso: candidate,
    dateUtc,
    isFutureDate: candidate > todayIso,
    isSchoolDay: isWeekdayUtc(dateUtc),
    formattedDate: formatUtcDateDisplay(dateUtc),
  };
}

function isWeekdayUtc(dateUtc: Date): boolean {
  const dow = dateUtc.getUTCDay();
  return dow !== 0 && dow !== 6;
}

function formatUtcDateDisplay(dateUtc: Date): string {
  return dateUtc.toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Load active students and their attendance status for a single date.
 * Gate arrivals (parent confirmation or staff sign-in) establish PRESENT;
 * students who have not signed in are ABSENT for the day.
 */
export async function loadAttendanceSheet(options?: {
  dateIso?: string;
  className?: string;
  prismaClient?: typeof prisma;
  now?: Date;
}): Promise<AttendanceSheetResult> {
  const db = options?.prismaClient ?? prisma;
  const parsed = parseAttendanceDateUtc(options?.dateIso, options?.now);
  const selectedClass = options?.className?.trim() || '';

  const allActiveStudents = await db.student.findMany({
    where: { leftAt: null },
    select: {
      id: true,
      studentNumber: true,
      name: true,
      className: true,
    },
    orderBy: [{ className: 'asc' }, { name: 'asc' }],
  });

  const classesSet = new Set<string>();
  for (const s of allActiveStudents) {
    if (s.className) classesSet.add(s.className);
  }
  const classes = Array.from(classesSet).sort((a, b) => a.localeCompare(b));

  const students = selectedClass
    ? allActiveStudents.filter((s: { className: string }) => s.className === selectedClass)
    : allActiveStudents;

  const studentIds = students.map((s: { id: string }) => s.id);

  const [records, confirmations] =
    studentIds.length > 0
      ? await Promise.all([
          db.attendanceRecord.findMany({
            where: {
              date: parsed.dateUtc,
              studentId: { in: studentIds },
            },
            select: {
              id: true,
              studentId: true,
              status: true,
              source: true,
              recordedByStaff: {
                select: { name: true },
              },
            },
          }),
          db.arrivalConfirmation.findMany({
            where: {
              date: parsed.dateUtc,
              studentId: { in: studentIds },
            },
            select: {
              studentId: true,
              time: true,
            },
          }),
        ])
      : [[], []];

  const recordMap = new Map<
    string,
    { status: AttendanceMarkStatus; source: AttendanceRecordSource; staffName: string | null }
  >();
  for (const r of records) {
    recordMap.set(r.studentId, {
      status: r.status,
      source: r.source,
      staffName: r.recordedByStaff?.name ?? null,
    });
  }

  const confirmationMap = new Map<string, Date>();
  for (const c of confirmations) {
    confirmationMap.set(c.studentId, new Date(c.time));
  }

  let present = 0;
  let absent = 0;

  const rows: AttendanceSheetRow[] = students.map(
    (s: { id: string; studentNumber: string; name: string; className: string }) => {
      const rec = recordMap.get(s.id);
      const confirmationTime = confirmationMap.get(s.id);

      const hasGateConfirmation = Boolean(confirmationTime);
      const status: AttendanceMarkStatus = hasGateConfirmation
        ? 'PRESENT'
        : rec?.status === 'PRESENT'
          ? 'PRESENT'
          : 'ABSENT';

      const source: AttendanceRecordSource | null = hasGateConfirmation
        ? 'PARENT_CONFIRMATION'
        : rec?.source ?? null;

      if (status === 'PRESENT') present += 1;
      else absent += 1;

      return {
        studentId: s.id,
        studentNumber: s.studentNumber,
        studentName: s.name,
        className: s.className,
        status,
        source,
        parentConfirmedTime: confirmationTime ? formatLagosTime(confirmationTime) : null,
        recordedByStaffName: rec?.staffName ?? null,
      };
    }
  );

  const scheduleSettings = await loadArrivalScheduleSettings(db);
  const isConfiguredSchoolDay = isSchoolDayWithSettings(parsed.dateUtc, scheduleSettings);

  return {
    dateIso: parsed.dateIso,
    formattedDate: parsed.formattedDate,
    isSchoolDay: isConfiguredSchoolDay,
    isFutureDate: parsed.isFutureDate,
    classes,
    rows,
    counts: {
      total: rows.length,
      present,
      absent,
    },
  };
}

/**
 * Record or update staff attendance for one or more active students on a given date.
 * Staff entries have source = 'STAFF' and act as the source of truth.
 */
export async function recordStaffAttendance(input: {
  studentIds: string[];
  dateIso?: string;
  status: AttendanceMarkStatus;
  staffUserId: string;
  actorRole: 'staff' | 'admin';
  prismaClient?: typeof prisma;
  now?: Date;
}): Promise<RecordAttendanceResult> {
  if (input.status !== 'PRESENT' && input.status !== 'ABSENT') {
    return { success: false, error: 'Attendance status must be PRESENT or ABSENT.' };
  }

  const uniqueStudentIds = Array.from(
    new Set(
      (input.studentIds || [])
        .map((id) => (typeof id === 'string' ? id.trim() : ''))
        .filter(Boolean)
    )
  );

  if (uniqueStudentIds.length === 0) {
    return { success: false, error: 'Select at least one student to record attendance.' };
  }

  const parsed = parseAttendanceDateUtc(input.dateIso, input.now);
  if (!parsed.valid) {
    return { success: false, error: 'Invalid attendance date selected.' };
  }

  if (parsed.isFutureDate) {
    return { success: false, error: 'Attendance cannot be recorded for a future date.' };
  }

  const db = optionsOrDb(input.prismaClient);

  const activeStudents = await db.student.findMany({
    where: {
      id: { in: uniqueStudentIds },
      leftAt: null,
    },
    select: { id: true },
  });

  if (activeStudents.length !== uniqueStudentIds.length) {
    return {
      success: false,
      error: 'One or more selected students could not be found or are no longer active.',
    };
  }

  // Preserve matching parent arrival confirmation timestamp if one exists for the student & date
  const confirmations = await db.arrivalConfirmation.findMany({
    where: {
      studentId: { in: uniqueStudentIds },
      date: parsed.dateUtc,
    },
    select: {
      studentId: true,
      time: true,
    },
  });

  const confirmationTimeMap = new Map<string, Date>();
  for (const c of confirmations) {
    confirmationTimeMap.set(c.studentId, new Date(c.time));
  }

  let updatedCount = 0;
  for (const studentId of uniqueStudentIds) {
    const matchedTime = confirmationTimeMap.get(studentId) ?? null;

    const saved = await db.attendanceRecord.upsert({
      where: {
        studentId_date: {
          studentId,
          date: parsed.dateUtc,
        },
      },
      create: {
        studentId,
        date: parsed.dateUtc,
        time: matchedTime,
        status: input.status,
        source: 'STAFF',
        recordedByStaffId: input.staffUserId,
      },
      update: {
        time: matchedTime,
        status: input.status,
        source: 'STAFF',
        recordedByStaffId: input.staffUserId,
      },
    });

    updatedCount += 1;

    // Log with record CUID only — omit student identifiers and attendance status per RULES_LOGGING.md Rule 2
    logEvent({
      level: 'info',
      event: 'staff_attendance_recorded',
      actorType: input.actorRole,
      actorId: input.staffUserId,
      entityType: 'AttendanceRecord',
      entityId: saved.id,
      outcome: 'success',
    });
  }

  return { success: true, updatedCount };
}

function optionsOrDb(client?: typeof prisma) {
  return client ?? prisma;
}

export type ParentAttendanceStatus = 'PRESENT' | 'ABSENT';

export interface ParentAttendanceHistoryRow {
  id: string;
  date: string;
  status: ParentAttendanceStatus;
  time: string | null;
  source: AttendanceRecordSource | null;
  sourceLabel: 'Staff' | 'Parent confirmation' | '—';
  isCurrentTerm: boolean;
}

export interface BuildParentAttendanceHistoryInput {
  records: ReadonlyArray<{
    id: string;
    date: Date | string;
    time: Date | string | null;
    status: AttendanceMarkStatus;
    source: AttendanceRecordSource;
  }>;
  terms: ReadonlyArray<{
    termId: string;
    startDate: string | null;
    endDate: string | null;
  }>;
  currentTermId: string | null;
  now?: Date;
}

/**
 * Builds parent-facing attendance history across started terms, marking eligible past
 * weekdays (Mon-Fri up to today in Africa/Lagos) without a sign-in record as 'ABSENT'
 * and excluding weekends and future dates.
 */
export function buildParentAttendanceHistory(
  input: BuildParentAttendanceHistoryInput
): {
  presentCount: number;
  absentCount: number;
  records: ParentAttendanceHistoryRow[];
} {
  const todayIso = getLagosTodayIso(input.now ?? new Date());
  const recordByDate = new Map<
    string,
    BuildParentAttendanceHistoryInput['records'][number]
  >();

  for (const rec of input.records) {
    const dt = new Date(rec.date);
    if (Number.isNaN(dt.getTime())) continue;
    const key = dt.toISOString().slice(0, 10);
    if (!recordByDate.has(key)) {
      recordByDate.set(key, rec);
    }
  }

  const emittedDateKeys = new Set<string>();
  const rows: ParentAttendanceHistoryRow[] = [];

  for (const term of input.terms) {
    if (!term.startDate || !term.endDate) continue;
    const startIso = term.startDate.slice(0, 10);
    const endIso = term.endDate.slice(0, 10);
    if (startIso > todayIso || endIso < startIso) continue;

    const effectiveEndIso = endIso < todayIso ? endIso : todayIso;
    const [sy, sm, sd] = startIso.split('-').map(Number);
    const [ey, em, ed] = effectiveEndIso.split('-').map(Number);
    if (!sy || !sm || !sd || !ey || !em || !ed) continue;

    const cursor = new Date(Date.UTC(sy, sm - 1, sd, 0, 0, 0, 0));
    const endUtc = new Date(Date.UTC(ey, em - 1, ed, 0, 0, 0, 0));
    const isCurrentTerm = input.currentTermId ? term.termId === input.currentTermId : false;

    while (cursor.getTime() <= endUtc.getTime()) {
      if (isWeekdayUtc(cursor)) {
        const dateKey = cursor.toISOString().slice(0, 10);
        if (!emittedDateKeys.has(dateKey)) {
          emittedDateKeys.add(dateKey);
          const rec = recordByDate.get(dateKey);
          if (rec) {
            rows.push({
              id: rec.id,
              date: cursor.toISOString(),
              status: rec.status,
              time: rec.time ? new Date(rec.time).toISOString() : null,
              source: rec.source,
              sourceLabel:
                rec.source === 'PARENT_CONFIRMATION' ? 'Parent confirmation' : 'Staff',
              isCurrentTerm,
            });
          } else {
            rows.push({
              id: `absent-${dateKey}`,
              date: cursor.toISOString(),
              status: 'ABSENT',
              time: null,
              source: null,
              sourceLabel: '—',
              isCurrentTerm,
            });
          }
        }
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  }

  const currentTermObj = input.currentTermId
    ? input.terms.find((t) => t.termId === input.currentTermId) ?? null
    : null;
  const currentStartIso = currentTermObj?.startDate?.slice(0, 10) ?? null;
  const currentEndIso = currentTermObj?.endDate?.slice(0, 10) ?? null;

  for (const [dateKey, rec] of recordByDate.entries()) {
    if (emittedDateKeys.has(dateKey)) continue;
    const isCurrentTerm =
      currentStartIso && currentEndIso
        ? dateKey >= currentStartIso && dateKey <= currentEndIso
        : !currentTermObj;
    rows.push({
      id: rec.id,
      date: new Date(rec.date).toISOString(),
      status: rec.status,
      time: rec.time ? new Date(rec.time).toISOString() : null,
      source: rec.source,
      sourceLabel: rec.source === 'PARENT_CONFIRMATION' ? 'Parent confirmation' : 'Staff',
      isCurrentTerm,
    });
  }

  rows.sort((a, b) => b.date.localeCompare(a.date));

  let presentCount = 0;
  let absentCount = 0;
  for (const row of rows) {
    if (!row.isCurrentTerm) continue;
    if (row.status === 'PRESENT') presentCount += 1;
    else if (row.status === 'ABSENT') absentCount += 1;
  }

  return { presentCount, absentCount, records: rows };
}
