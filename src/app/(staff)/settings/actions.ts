'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { assertAdminSession } from '@/lib/auth';
import { logEvent } from '@/lib/logging';
import {
  getAcademicCalendar,
  saveAcademicCalendar,
  type AcademicCalendarSetting,
} from '@/lib/attendance/calendar';

export interface OperationalSettingsConfig {
  frontDeskWhatsapp: string;
  arrivalWindowStart: string;
  arrivalWindowEnd: string;
  dailyAiQuestionLimit: number;
}

const DEFAULT_OPERATIONAL_SETTINGS: OperationalSettingsConfig = {
  frontDeskWhatsapp:
    process.env.NEXT_PUBLIC_FRONT_DESK_WHATSAPP || process.env.FRONT_DESK_WHATSAPP || '',
  arrivalWindowStart: '06:30',
  arrivalWindowEnd: '09:30',
  dailyAiQuestionLimit: 20,
};

const OPERATIONAL_SETTINGS_KEY = 'operational_settings';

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

export async function getOperationalSettings(): Promise<OperationalSettingsConfig> {
  try {
    const row = await prisma.schoolSetting.findUnique({
      where: { key: OPERATIONAL_SETTINGS_KEY },
    });
    if (!row) return DEFAULT_OPERATIONAL_SETTINGS;
    const parsed = JSON.parse(row.value) as Partial<OperationalSettingsConfig>;
    return {
      frontDeskWhatsapp:
        typeof parsed.frontDeskWhatsapp === 'string'
          ? parsed.frontDeskWhatsapp
          : DEFAULT_OPERATIONAL_SETTINGS.frontDeskWhatsapp,
      arrivalWindowStart:
        typeof parsed.arrivalWindowStart === 'string' && parsed.arrivalWindowStart
          ? parsed.arrivalWindowStart
          : DEFAULT_OPERATIONAL_SETTINGS.arrivalWindowStart,
      arrivalWindowEnd:
        typeof parsed.arrivalWindowEnd === 'string' && parsed.arrivalWindowEnd
          ? parsed.arrivalWindowEnd
          : DEFAULT_OPERATIONAL_SETTINGS.arrivalWindowEnd,
      dailyAiQuestionLimit:
        typeof parsed.dailyAiQuestionLimit === 'number' && parsed.dailyAiQuestionLimit > 0
          ? parsed.dailyAiQuestionLimit
          : DEFAULT_OPERATIONAL_SETTINGS.dailyAiQuestionLimit,
    };
  } catch {
    return DEFAULT_OPERATIONAL_SETTINGS;
  }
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

  const trimmedWhatsapp = input.frontDeskWhatsapp.trim();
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

  const payload: OperationalSettingsConfig = {
    frontDeskWhatsapp: trimmedWhatsapp,
    arrivalWindowStart: input.arrivalWindowStart,
    arrivalWindowEnd: input.arrivalWindowEnd,
    dailyAiQuestionLimit: limit,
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
    revalidatePath('/');
    return { success: true, data: payload };
  } catch {
    return {
      success: false,
      errors: ['Failed to save operational settings.'],
    };
  }
}
