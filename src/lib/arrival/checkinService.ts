import 'server-only';
import crypto from 'node:crypto';
import { prisma } from '@/lib/db';
import { logEvent } from '@/lib/logging';
import {
  checkPersistentIpRateLimit,
  recordPersistentIpFailedAttempt,
  resetPersistentRateLimit,
} from '@/lib/auth/rateLimit';
import { generateQrSvg } from './qr';

export const LAGOS_TIMEZONE = 'Africa/Lagos';
export const ARRIVAL_WINDOW_START_MINUTES = 6 * 60 + 30; // 06:30 AM
export const ARRIVAL_WINDOW_END_MINUTES = 10 * 60;       // 10:00 AM

export interface ArrivalScheduleHoliday {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

export interface ArrivalScheduleSettings {
  arrivalWindowStart: string; // HH:MM
  arrivalWindowEnd: string;   // HH:MM
  operatingDays: string[];    // ['MON', 'TUE', ...]
  schoolHolidays: ArrivalScheduleHoliday[];
}

export const DEFAULT_ARRIVAL_SCHEDULE_SETTINGS: ArrivalScheduleSettings = {
  arrivalWindowStart: '06:30',
  arrivalWindowEnd: '10:00',
  operatingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
  schoolHolidays: [],
};

const WEEKDAY_MAP: Record<string, string> = {
  Mon: 'MON',
  Tue: 'TUE',
  Wed: 'WED',
  Thu: 'THU',
  Fri: 'FRI',
  Sat: 'SAT',
  Sun: 'SUN',
};

function parseTimeToMinutes(hhmm: string, fallbackMinutes: number): number {
  const match = hhmm.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) return fallbackMinutes;
  return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
}

function formatTime12Hour(hhmm: string): string {
  const match = hhmm.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) return hhmm;
  const hour24 = parseInt(match[1], 10);
  const minute = match[2];
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${minute} ${suffix}`;
}

export function getLagosDateIso(d: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: LAGOS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.formatToParts(d);
  const year = parts.find((p) => p.type === 'year')!.value;
  const month = parts.find((p) => p.type === 'month')!.value;
  const day = parts.find((p) => p.type === 'day')!.value;
  return `${year}-${month}-${day}`;
}

export function isSchoolDayWithSettings(
  d: Date,
  settings: Pick<ArrivalScheduleSettings, 'operatingDays' | 'schoolHolidays'>
): boolean {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: LAGOS_TIMEZONE,
    weekday: 'short',
  });
  const dayCode = WEEKDAY_MAP[formatter.format(d)] || '';
  const operatingDays =
    Array.isArray(settings.operatingDays) && settings.operatingDays.length > 0
      ? settings.operatingDays
      : DEFAULT_ARRIVAL_SCHEDULE_SETTINGS.operatingDays;

  if (!operatingDays.includes(dayCode)) {
    return false;
  }

  const dateIso = getLagosDateIso(d);
  const holidays = Array.isArray(settings.schoolHolidays) ? settings.schoolHolidays : [];
  for (const h of holidays) {
    if (h?.startDate && h?.endDate && dateIso >= h.startDate && dateIso <= h.endDate) {
      return false;
    }
  }

  return true;
}

export function isWithinArrivalWindowWithSettings(
  d: Date,
  settings: Pick<ArrivalScheduleSettings, 'arrivalWindowStart' | 'arrivalWindowEnd'>
): boolean {
  const startMinutes = parseTimeToMinutes(
    settings.arrivalWindowStart,
    ARRIVAL_WINDOW_START_MINUTES
  );
  const endMinutes = parseTimeToMinutes(settings.arrivalWindowEnd, ARRIVAL_WINDOW_END_MINUTES);
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: LAGOS_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const timeStr = formatter.format(d);
  const [hour, minute] = timeStr.split(':').map(Number);
  const totalMinutes = hour * 60 + minute;

  return totalMinutes >= startMinutes && totalMinutes <= endMinutes;
}

export function getArrivalWindowExpiryWithSettings(
  dateOnly: Date,
  arrivalWindowEnd: string = DEFAULT_ARRIVAL_SCHEDULE_SETTINGS.arrivalWindowEnd
): Date {
  const endMinutes = parseTimeToMinutes(arrivalWindowEnd, ARRIVAL_WINDOW_END_MINUTES);
  // Africa/Lagos is UTC+1 (60 minutes ahead of UTC)
  const utcMs = dateOnly.getTime() + (endMinutes - 60) * 60 * 1000;
  return new Date(utcMs);
}

export async function loadArrivalScheduleSettings(
  db: typeof prisma
): Promise<ArrivalScheduleSettings> {
  try {
    const row = await db.schoolSetting?.findUnique?.({
      where: { key: 'operational_settings' },
    });
    if (!row?.value) return DEFAULT_ARRIVAL_SCHEDULE_SETTINGS;
    const parsed = JSON.parse(row.value) as Partial<ArrivalScheduleSettings>;
    return {
      arrivalWindowStart:
        typeof parsed.arrivalWindowStart === 'string' && parsed.arrivalWindowStart
          ? parsed.arrivalWindowStart
          : DEFAULT_ARRIVAL_SCHEDULE_SETTINGS.arrivalWindowStart,
      arrivalWindowEnd:
        typeof parsed.arrivalWindowEnd === 'string' && parsed.arrivalWindowEnd
          ? parsed.arrivalWindowEnd
          : DEFAULT_ARRIVAL_SCHEDULE_SETTINGS.arrivalWindowEnd,
      operatingDays:
        Array.isArray(parsed.operatingDays) && parsed.operatingDays.length > 0
          ? parsed.operatingDays
          : DEFAULT_ARRIVAL_SCHEDULE_SETTINGS.operatingDays,
      schoolHolidays: Array.isArray(parsed.schoolHolidays) ? parsed.schoolHolidays : [],
    };
  } catch {
    return DEFAULT_ARRIVAL_SCHEDULE_SETTINGS;
  }
}

// In-memory rate limiting for manual code attempts (5 attempts per parent per 15 minutes)
const failedAttemptsMap = new Map<string, { count: number; resetAt: number }>();

/**
 * Normalizes a timestamp to the calendar date at UTC midnight according to Lagos time.
 */
export function getCalendarDateUtc(d: Date = new Date()): Date {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: LAGOS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.formatToParts(d);
  const year = parseInt(parts.find((p) => p.type === 'year')!.value, 10);
  const month = parseInt(parts.find((p) => p.type === 'month')!.value, 10) - 1;
  const day = parseInt(parts.find((p) => p.type === 'day')!.value, 10);

  return new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
}

/**
 * Determines whether the given date falls on a school day (Monday through Friday in Lagos).
 */
export function isSchoolDay(d: Date = new Date()): boolean {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: LAGOS_TIMEZONE,
    weekday: 'short',
  });
  const dayStr = formatter.format(d);
  return dayStr !== 'Sat' && dayStr !== 'Sun';
}

/**
 * Determines whether the given timestamp is within the official arrival window (6:30 AM - 10:00 AM Lagos time).
 */
export function isWithinArrivalWindow(d: Date = new Date()): boolean {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: LAGOS_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const timeStr = formatter.format(d);
  const [hour, minute] = timeStr.split(':').map(Number);
  const totalMinutes = hour * 60 + minute;

  return totalMinutes >= ARRIVAL_WINDOW_START_MINUTES && totalMinutes <= ARRIVAL_WINDOW_END_MINUTES;
}

/**
 * Calculates the exact expiry timestamp for today's arrival window (10:00 AM Lagos time, which is 09:00 AM UTC).
 */
export function getArrivalWindowExpiry(dateOnly: Date): Date {
  // 10:00 AM in Lagos (UTC+1) is 09:00 AM UTC
  return new Date(dateOnly.getTime() + 9 * 60 * 60 * 1000);
}

/**
 * Formats a Date object in Africa/Lagos timezone for user display.
 */
export function formatLagosTime(d: Date = new Date()): string {
  return d.toLocaleTimeString('en-US', {
    timeZone: LAGOS_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatLagosDate(d: Date = new Date()): string {
  return d.toLocaleDateString('en-GB', {
    timeZone: LAGOS_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Rate limit checker for failed manual code attempts (PRD §11.8: 5 attempts per 15 minutes).
 */
export function checkRateLimit(key: string): { isBlocked: boolean; remainingAttempts: number } {
  const now = Date.now();
  const entry = failedAttemptsMap.get(key);

  if (!entry) {
    return { isBlocked: false, remainingAttempts: 5 };
  }

  if (now > entry.resetAt) {
    failedAttemptsMap.delete(key);
    return { isBlocked: false, remainingAttempts: 5 };
  }

  if (entry.count >= 5) {
    return { isBlocked: true, remainingAttempts: 0 };
  }

  return { isBlocked: false, remainingAttempts: 5 - entry.count };
}

export function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = failedAttemptsMap.get(key);

  if (!entry || now > entry.resetAt) {
    failedAttemptsMap.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

export function clearRateLimit(key: string): void {
  failedAttemptsMap.delete(key);
}

export interface DailyArrivalCodeData {
  id: string;
  date: string;
  qrToken: string;
  qrSvg: string;
  manualCode: string;
  createdAt: string;
  expiresAt: string;
  isSchoolDay: boolean;
  isWithinArrivalWindow: boolean;
  formattedDate: string;
  formattedWindow: string;
}

/**
 * Generates or retrieves the single shared school ArrivalCode for today.
 * Scoped to the current school day, stored in Prisma ArrivalCode table.
 * Authorised staff can pass regenerate: true to replace the active code.
 */
export async function getOrCreateDailyArrivalCode(options?: {
  prismaClient?: typeof prisma;
  now?: Date;
  regenerate?: boolean;
}): Promise<DailyArrivalCodeData> {
  const db = options?.prismaClient ?? prisma;
  const now = options?.now ?? new Date();
  const schedule = await loadArrivalScheduleSettings(db);
  const dateOnly = getCalendarDateUtc(now);
  const expiresAt = getArrivalWindowExpiryWithSettings(dateOnly, schedule.arrivalWindowEnd);
  const onSchoolDay = isSchoolDayWithSettings(now, schedule);
  const inWindow = isWithinArrivalWindowWithSettings(now, schedule);
  const formattedWindow = `${formatTime12Hour(schedule.arrivalWindowStart)} – ${formatTime12Hour(schedule.arrivalWindowEnd)}`;

  // If not regenerating, check for existing code for today
  if (!options?.regenerate) {
    const existing = await db.arrivalCode.findUnique({
      where: { date: dateOnly },
    });

    if (existing) {
      return {
        id: existing.id,
        date: existing.date.toISOString(),
        qrToken: existing.qrTokenHash,
        qrSvg: generateQrSvg(existing.qrTokenHash, { size: 240 }),
        manualCode: existing.manualCode,
        createdAt: existing.createdAt.toISOString(),
        expiresAt: existing.expiresAt.toISOString(),
        isSchoolDay: onSchoolDay,
        isWithinArrivalWindow: inWindow,
        formattedDate: formatLagosDate(now),
        formattedWindow,
      };
    }
  }

  // Generate 128-bit random token for QR code (32 hex characters)
  const qrTokenHash = crypto.randomBytes(16).toString('hex');
  // Generate 6-digit numeric manual fallback code
  const manualCode = crypto.randomInt(100000, 1000000).toString();

  const codeRecord = await db.arrivalCode.upsert({
    where: { date: dateOnly },
    update: {
      qrTokenHash,
      manualCode,
      createdAt: now,
      expiresAt,
    },
    create: {
      date: dateOnly,
      qrTokenHash,
      manualCode,
      createdAt: now,
      expiresAt,
    },
  });

  logEvent({
    level: 'info',
    event: options?.regenerate ? 'arrival_code_regenerated' : 'arrival_code_created',
    actorType: 'staff',
    outcome: 'success',
    details: {
      date: dateOnly.toISOString(),
      expiresAt: expiresAt.toISOString(),
    },
  });

  return {
    id: codeRecord.id,
    date: codeRecord.date.toISOString(),
    qrToken: codeRecord.qrTokenHash,
    qrSvg: generateQrSvg(codeRecord.qrTokenHash, { size: 240 }),
    manualCode: codeRecord.manualCode,
    createdAt: codeRecord.createdAt.toISOString(),
    expiresAt: codeRecord.expiresAt.toISOString(),
    isSchoolDay: onSchoolDay,
    isWithinArrivalWindow: inWindow,
    formattedDate: formatLagosDate(now),
    formattedWindow,
  };
}

/**
 * Validates a submitted QR or manual arrival code against the active ArrivalCode record.
 */
export interface ActiveArrivalCodeRecord {
  id: string;
  date: Date;
  qrTokenHash: string;
  manualCode: string;
  createdAt: Date | string;
  expiresAt: Date | string;
}

export interface ArrivalConfirmationSummary {
  id: string;
  date: Date | string;
  time: Date | string;
  method: string;
  status: string;
  timeFormatted?: string;
}

export interface ArrivalStudentSummary {
  id: string;
  name: string;
  studentNumber: string;
  className: string;
}

export async function validateArrivalCode(
  submittedCode: string,
  method: 'QR' | 'MANUAL_CODE',
  options?: {
    prismaClient?: typeof prisma;
    now?: Date;
    bypassWindowCheck?: boolean;
    bypassSchoolDayCheck?: boolean;
  }
): Promise<{ valid: boolean; codeRecord?: ActiveArrivalCodeRecord; error?: string }> {
  const db = options?.prismaClient ?? prisma;
  const now = options?.now ?? new Date();

  // 1. Non-school day rule (PRD §11.9) & Arrival window rule (PRD §11.2, §11.18)
  const schedule = await loadArrivalScheduleSettings(db);
  if (!options?.bypassSchoolDayCheck && !isSchoolDayWithSettings(now, schedule)) {
    return { valid: false, error: 'There is no school today.' };
  }

  if (!options?.bypassWindowCheck && !isWithinArrivalWindowWithSettings(now, schedule)) {
    return {
      valid: false,
      error: `The arrival window is closed for today. Arrival can only be confirmed between ${formatTime12Hour(schedule.arrivalWindowStart)} and ${formatTime12Hour(schedule.arrivalWindowEnd)}.`,
    };
  }

  // 3. Lookup active ArrivalCode for today
  const dateOnly = getCalendarDateUtc(now);
  const activeCode = await db.arrivalCode.findUnique({
    where: { date: dateOnly },
  });

  if (!activeCode) {
    return {
      valid: false,
      error: 'No arrival code has been generated for today. Please notify staff at the school gate.',
    };
  }

  // 4. Code expiry check (PRD §11.10)
  if (now.getTime() > new Date(activeCode.expiresAt).getTime()) {
    return {
      valid: false,
      error: 'This code has expired for today. Please contact the Front Desk Officer if your child is present.',
    };
  }

  // 5. Code comparison
  const cleanCode = (submittedCode || '').trim();
  let matches = false;

  if (method === 'QR') {
    const cleanToken = cleanCode.replace(/^SP:/, '').trim();
    matches = cleanToken === activeCode.qrTokenHash;
  } else {
    // 6-digit numeric match
    matches = cleanCode === activeCode.manualCode;
  }

  if (!matches) {
    return {
      valid: false,
      error: 'This code is not valid. Try scanning again or enter the code shown at the gate.',
    };
  }

  return { valid: true, codeRecord: activeCode };
}

export interface ConfirmArrivalResult {
  success: boolean;
  status: number;
  message?: string;
  error?: string;
  isAlreadyConfirmed?: boolean;
  arrival?: ArrivalConfirmationSummary;
  student?: ArrivalStudentSummary;
}

/**
 * Core confirmation routine for POST /api/arrival/confirm.
 * Enforces server-side authorization, school day, arrival window, duplicate prevention,
 * and creates AttendanceRecord (PRESENT, source PARENT_CONFIRMATION) per PRD Addendum §2.1.
 */
export async function confirmStudentArrival(params: {
  parentId: string;
  studentId: string;
  code: string;
  method: 'QR' | 'MANUAL_CODE';
  options?: {
    prismaClient?: typeof prisma;
    now?: Date;
    bypassWindowCheck?: boolean;
    bypassSchoolDayCheck?: boolean;
  };
}): Promise<ConfirmArrivalResult> {
  const { parentId, studentId, code, method, options } = params;
  const db = options?.prismaClient ?? prisma;
  const now = options?.now ?? new Date();
  const dateOnly = getCalendarDateUtc(now);

  // Persistent rate limit check for parent session (backed by Prisma RateLimit)
  const rateLimit = await checkPersistentIpRateLimit(parentId, 'arrival_manual', {
    prismaClient: db as never,
    now,
  });
  if (!rateLimit.allowed) {
    return {
      success: false,
      status: 429,
      error: 'Too many invalid code attempts. Please wait 15 minutes before trying again.',
    };
  }

  // 1. Verify ParentStudent authorization link (PRD §11.11, RULES_AUTH Rule 2)
  const link = await db.parentStudent.findUnique({
    where: {
      parentId_studentId: {
        parentId,
        studentId,
      },
    },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          studentNumber: true,
          className: true,
          leftAt: true,
        },
      },
    },
  });

  if (!link || Boolean(link.student.leftAt)) {
    logEvent({
      level: 'warn',
      event: 'arrival_auth_failed',
      actorType: 'parent',
      actorId: parentId,
      entityType: 'Student',
      entityId: studentId,
      outcome: 'failure',
    });
    return {
      success: false,
      status: 403,
      error: 'Access denied: You are not authorized to confirm arrival for this student.',
    };
  }

  // 2. Validate Code against active ArrivalCode
  const validation = await validateArrivalCode(code, method, {
    prismaClient: db,
    now,
    bypassWindowCheck: options?.bypassWindowCheck,
    bypassSchoolDayCheck: options?.bypassSchoolDayCheck,
  });

  if (!validation.valid) {
    if (method === 'MANUAL_CODE') {
      await recordPersistentIpFailedAttempt(parentId, 'arrival_manual', {
        prismaClient: db as never,
        now,
      });
    }
    logEvent({
      level: 'warn',
      event: 'arrival_code_invalid',
      actorType: 'parent',
      actorId: parentId,
      entityType: 'Student',
      entityId: studentId,
      outcome: 'failure',
      details: { reason: validation.error, method },
    });
    return {
      success: false,
      status: 400,
      error: validation.error,
    };
  }

  // Clear persistent rate limits on valid code
  await resetPersistentRateLimit(parentId, 'arrival_manual', {
    prismaClient: db as never,
  });

  // 3. Duplicate Prevention: Check if arrival already confirmed today (PRD §11.12)
  const existingConfirmation = await db.arrivalConfirmation.findUnique({
    where: {
      studentId_date: {
        studentId,
        date: dateOnly,
      },
    },
  });

  if (existingConfirmation) {
    const formattedTime = formatLagosTime(new Date(existingConfirmation.time));
    return {
      success: true,
      status: 200,
      isAlreadyConfirmed: true,
      message: `Arrival already confirmed for ${link.student.name} today at ${formattedTime}.`,
      arrival: existingConfirmation,
      student: link.student,
    };
  }

  // 4. Ensure default School record exists
  let school = await db.school.findFirst();
  if (!school) {
    school = await db.school.create({
      data: { name: 'SchoolPass Academy' },
    });
  }

  // 5. Create ArrivalConfirmation record
  const arrival = await db.arrivalConfirmation.create({
    data: {
      studentId,
      parentId,
      schoolId: school.id,
      date: dateOnly,
      time: now,
      method,
      status: 'CONFIRMED',
    },
  });

  // 6. Record or preserve AttendanceRecord per PRD Addendum §2.1
  const existingAttendance = await db.attendanceRecord.findUnique({
    where: {
      studentId_date: {
        studentId,
        date: dateOnly,
      },
    },
  });

  if (!existingAttendance) {
    await db.attendanceRecord.create({
      data: {
        studentId,
        date: dateOnly,
        time: now,
        status: 'PRESENT',
        source: 'PARENT_CONFIRMATION',
      },
    });
  } else if (existingAttendance.source === 'PARENT_CONFIRMATION') {
    await db.attendanceRecord.update({
      where: { id: existingAttendance.id },
      data: {
        time: now,
        status: 'PRESENT',
      },
    });
  }
  // If existingAttendance.source === 'STAFF', it is left unchanged (staff is source of truth)

  logEvent({
    level: 'info',
    event: 'arrival_confirmation_created',
    actorType: 'parent',
    actorId: parentId,
    entityType: 'ArrivalConfirmation',
    entityId: arrival.id,
    outcome: 'success',
    details: {
      studentId,
      method,
      time: now.toISOString(),
    },
  });

  const formattedTime = formatLagosTime(now);

  return {
    success: true,
    status: 200,
    isAlreadyConfirmed: false,
    message: `Morning arrival confirmed for ${link.student.name} at ${formattedTime}.`,
    arrival,
    student: link.student,
  };
}

/**
 * Retrieves today's arrival confirmation status for a specific student.
 */
export async function getStudentArrivalStatus(
  studentId: string,
  parentId: string,
  options?: {
    prismaClient?: typeof prisma;
    now?: Date;
  }
): Promise<{
  success: boolean;
  status: number;
  confirmed: boolean;
  arrival?: ArrivalConfirmationSummary;
  student?: ArrivalStudentSummary;
  isSchoolDay: boolean;
  isWithinArrivalWindow: boolean;
  error?: string;
}> {
  const db = options?.prismaClient ?? prisma;
  const now = options?.now ?? new Date();
  const dateOnly = getCalendarDateUtc(now);

  const link = await db.parentStudent.findUnique({
    where: {
      parentId_studentId: {
        parentId,
        studentId,
      },
    },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          studentNumber: true,
          className: true,
          leftAt: true,
        },
      },
    },
  });

  const schedule = await loadArrivalScheduleSettings(db);
  const onSchoolDay = isSchoolDayWithSettings(now, schedule);
  const inWindow = isWithinArrivalWindowWithSettings(now, schedule);

  if (!link || Boolean(link.student.leftAt)) {
    logEvent({
      level: 'warn',
      event: 'arrival_status_unauthorized',
      actorType: 'parent',
      actorId: parentId,
      entityType: 'student',
      entityId: studentId,
      outcome: 'failure',
      details: {
        reason: !link ? 'no_active_link' : 'student_departed',
      },
    });
    return {
      success: false,
      status: 403,
      confirmed: false,
      isSchoolDay: onSchoolDay,
      isWithinArrivalWindow: inWindow,
      error: 'Access denied: You are not authorized to view records for this student.',
    };
  }

  const studentSummary: ArrivalStudentSummary = {
    id: link.student.id,
    name: link.student.name,
    studentNumber: link.student.studentNumber,
    className: link.student.className,
  };

  const arrival = await db.arrivalConfirmation.findUnique({
    where: {
      studentId_date: {
        studentId,
        date: dateOnly,
      },
    },
  });

  if (arrival) {
    const formattedTime = formatLagosTime(new Date(arrival.time));
    return {
      success: true,
      status: 200,
      confirmed: true,
      arrival: {
        id: arrival.id,
        date: arrival.date.toISOString(),
        time: arrival.time.toISOString(),
        timeFormatted: formattedTime,
        method: arrival.method,
        status: arrival.status,
      },
      student: studentSummary,
      isSchoolDay: onSchoolDay,
      isWithinArrivalWindow: inWindow,
    };
  }

  return {
    success: true,
    status: 200,
    confirmed: false,
    student: studentSummary,
    isSchoolDay: onSchoolDay,
    isWithinArrivalWindow: inWindow,
  };
}
