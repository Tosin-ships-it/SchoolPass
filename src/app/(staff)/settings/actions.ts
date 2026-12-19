'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { assertAdminSession } from '@/lib/auth';
import { logEvent } from '@/lib/logging';
import {
  getAcademicCalendar,
  readOperationalSettings,
  saveAcademicCalendar,
  type AcademicCalendarSetting,
  type OperationalSettingsConfig,
  type SchoolHolidayEntry,
  type WeekdayCode,
} from '@/lib/attendance/calendar';

export type { OperationalSettingsConfig, SchoolHolidayEntry, WeekdayCode };

const ALL_WEEKDAY_CODES: WeekdayCode[] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

const OPERATIONAL_SETTINGS_KEY = 'operational_settings';

function isValidIsoCalendarDate(value: string): boolean {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);
  const d = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  return (
    !Number.isNaN(d.getTime()) &&
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  errors?: string[];
}

/**
 * Fetch the academic calendar setting.
 * Restricted to authenticated Admin users only.
 */
export async function getAcademicCalendarAction(): Promise<ActionResult<AcademicCalendarSetting>> {
  const adminCheck = await assertAdminSession();
  if (!adminCheck.authorized || !adminCheck.session) {
    return {
      success: false,
      errors: [adminCheck.error || 'Unauthorized. Admin privileges required.'],
    };
  }

  try {
    const calendar = await getAcademicCalendar();
    return { success: true, data: calendar };
  } catch {
    return {
      success: false,
      errors: ['Failed to load academic calendar settings.'],
    };
  }
}

/**
 * Save updated academic calendar settings.
 * Restricted to authenticated Admin users only.
 */
export async function saveAcademicCalendarAction(
  calendar: AcademicCalendarSetting
): Promise<ActionResult> {
  const adminCheck = await assertAdminSession();
  if (!adminCheck.authorized || !adminCheck.session) {
    return {
      success: false,
      errors: [adminCheck.error || 'Unauthorized. Admin privileges required.'],
    };
  }

  const adminUserId = adminCheck.session.user?.id || adminCheck.session.userId;
  const result = await saveAcademicCalendar(calendar, adminUserId);
  if (!result.success) {
    return {
      success: false,
      errors: result.errors || ['Validation failed.'],
    };
  }

  // Revalidate staff and admin views dependent on academic calendar
  revalidatePath('/settings');
  revalidatePath('/payments');
  revalidatePath('/dashboard');
  revalidatePath('/attendance');

  return { success: true };
}

export async function getOperationalSettingsAction(): Promise<
  ActionResult<OperationalSettingsConfig>
> {
  const adminCheck = await assertAdminSession();
  if (!adminCheck.authorized) {
    return {
      success: false,
      errors: [adminCheck.error || 'Unauthorized. Admin privileges required.'],
    };
  }

  const data = await readOperationalSettings();
  return { success: true, data };
}

export async function getOperationalSettings(): Promise<OperationalSettingsConfig> {
  const adminCheck = await assertAdminSession();
  if (!adminCheck.authorized) {
    throw new Error(adminCheck.error || 'Unauthorized. Admin privileges required.');
  }

  return readOperationalSettings();
}

export async function saveOperationalSettingsAction(
  input: OperationalSettingsConfig
): Promise<ActionResult<OperationalSettingsConfig>> {
  const adminCheck = await assertAdminSession();
  if (!adminCheck.authorized || !adminCheck.session) {
    return {
      success: false,
      errors: [adminCheck.error || 'Unauthorized. Admin privileges required.'],
    };
  }

  const trimmedSupportEmail = (input.supportEmail ?? '').trim();
  const trimmedSupportWhatsapp = (input.supportWhatsapp ?? '').trim();
  const trimmedFrontDeskEmail = (input.frontDeskEmail ?? '').trim();
  const trimmedWhatsapp = (input.frontDeskWhatsapp ?? '').trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!trimmedSupportEmail || trimmedSupportEmail.length > 255 || !emailRegex.test(trimmedSupportEmail)) {
    return {
      success: false,
      errors: ['Enter a valid General School Support email address.'],
    };
  }

  if (trimmedSupportWhatsapp && !/^\+?[0-9\s-]{8,20}$/.test(trimmedSupportWhatsapp)) {
    return {
      success: false,
      errors: ['Enter a valid General School Support WhatsApp phone number (e.g. +2348012345678).'],
    };
  }

  if (trimmedFrontDeskEmail && (trimmedFrontDeskEmail.length > 255 || !emailRegex.test(trimmedFrontDeskEmail))) {
    return {
      success: false,
      errors: ['Enter a valid Front Desk email address.'],
    };
  }

  if (trimmedWhatsapp && !/^\+?[0-9\s-]{8,20}$/.test(trimmedWhatsapp)) {
    return {
      success: false,
      errors: ['Enter a valid Front Desk WhatsApp phone number (e.g. +2348012345678).'],
    };
  }

  const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!timeRegex.test(input.arrivalWindowStart) || !timeRegex.test(input.arrivalWindowEnd)) {
    return {
      success: false,
      errors: ['Arrival window start and end must use HH:MM 24-hour format.'],
    };
  }

  if (input.arrivalWindowStart >= input.arrivalWindowEnd) {
    return {
      success: false,
      errors: ['Arrival window start time must be earlier than end time.'],
    };
  }

  const limit = Number(input.dailyAiQuestionLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) {
    return {
      success: false,
      errors: ['Daily AI question limit per parent must be a whole number between 1 and 200.'],
    };
  }

  const globalCap = Number(input.globalAiDailyCap);
  if (!Number.isInteger(globalCap) || globalCap < 0 || globalCap > 100000) {
    return {
      success: false,
      errors: ['Global daily AI question cap must be a whole number between 0 and 100000.'],
    };
  }

  const rawDays = Array.isArray(input.operatingDays) ? input.operatingDays : [];
  const daySet = new Set<WeekdayCode>();
  for (const d of rawDays) {
    if (typeof d === 'string' && ALL_WEEKDAY_CODES.includes(d as WeekdayCode)) {
      daySet.add(d as WeekdayCode);
    }
  }
  const operatingDays = ALL_WEEKDAY_CODES.filter((d) => daySet.has(d));
  if (operatingDays.length === 0) {
    return {
      success: false,
      errors: ['Select at least one operating school day.'],
    };
  }

  const rawHolidays = Array.isArray(input.schoolHolidays) ? input.schoolHolidays : [];
  const schoolHolidays: SchoolHolidayEntry[] = [];
  for (let i = 0; i < rawHolidays.length; i += 1) {
    const h = rawHolidays[i];
    const label = typeof h?.label === 'string' ? h.label.trim() : '';
    const startDate = typeof h?.startDate === 'string' ? h.startDate.trim() : '';
    const endDate = typeof h?.endDate === 'string' && h.endDate.trim() ? h.endDate.trim() : startDate;

    if (!label || label.length > 80) {
      return {
        success: false,
        errors: ['Each school holiday must have a label (1 to 80 characters).'],
      };
    }
    if (!isValidIsoCalendarDate(startDate) || !isValidIsoCalendarDate(endDate)) {
      return {
        success: false,
        errors: [`Holiday "${label}" has an invalid calendar date.`],
      };
    }
    if (startDate > endDate) {
      return {
        success: false,
        errors: [`Holiday "${label}" start date must be on or before its end date.`],
      };
    }
    schoolHolidays.push({
      id: typeof h?.id === 'string' && h.id.trim() ? h.id.trim() : `holiday_${i + 1}`,
      label,
      startDate,
      endDate,
    });
  }

  const payload: OperationalSettingsConfig = {
    supportEmail: trimmedSupportEmail,
    supportWhatsapp: trimmedSupportWhatsapp,
    frontDeskEmail: trimmedFrontDeskEmail,
    frontDeskWhatsapp: trimmedWhatsapp,
    arrivalWindowStart: input.arrivalWindowStart,
    arrivalWindowEnd: input.arrivalWindowEnd,
    operatingDays,
    schoolHolidays,
    dailyAiQuestionLimit: limit,
    globalAiDailyCap: globalCap,
  };

  try {
    await prisma.schoolSetting.upsert({
      where: { key: OPERATIONAL_SETTINGS_KEY },
      update: { value: JSON.stringify(payload) },
      create: { key: OPERATIONAL_SETTINGS_KEY, value: JSON.stringify(payload) },
    });

    logEvent({
      level: 'info',
      event: 'admin_operational_settings_updated',
      actorType: 'admin',
      actorId: adminCheck.session.userId,
      entityType: 'SchoolSetting',
      entityId: OPERATIONAL_SETTINGS_KEY,
      outcome: 'success',
    });

    revalidatePath('/settings');
    revalidatePath('/dashboard');
    revalidatePath('/ask');
    revalidatePath('/office');
    revalidatePath('/arrival');
    revalidatePath('/arrival-code');
    revalidatePath('/attendance');
    revalidatePath('/about');
    revalidatePath('/for-schools');
    revalidatePath('/');
    return { success: true, data: payload };
  } catch {
    return {
      success: false,
      errors: ['Failed to save operational settings.'],
    };
  }
}
