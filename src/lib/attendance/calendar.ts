import 'server-only';
import { prisma } from '@/lib/db';
import { logEvent } from '@/lib/logging';

export interface AcademicTermConfig {
  termId: string;
  name: string;
  startDate: string | null;
  endDate: string | null;
}

export interface AcademicCalendarSetting {
  sessionYear: string;
  currentTermId: string | null;
  terms: AcademicTermConfig[];
  isConfigured?: boolean;
  isCurrentTermConfigured?: boolean;
  updatedAt?: string;
}

export interface CalendarValidationResult {
  valid: boolean;
  errors: string[];
  isFullyConfigured: boolean;
  isCurrentTermConfigured: boolean;
}

export const DEFAULT_ACADEMIC_SESSION = '2026/2027';
export const DEFAULT_CURRENT_TERM_ID = '2026/2027-T1';

/**
 * Returns the default initial academic calendar structure for SchoolPass.
 * Uses 2026/2027 First Term, with dates left unconfigured until official dates are provided.
 */
export function getDefaultAcademicCalendar(): AcademicCalendarSetting {
  return {
    sessionYear: DEFAULT_ACADEMIC_SESSION,
    currentTermId: DEFAULT_CURRENT_TERM_ID,
    terms: [
      {
        termId: '2026/2027-T1',
        name: 'First Term',
        startDate: null,
        endDate: null,
      },
      {
        termId: '2026/2027-T2',
        name: 'Second Term',
        startDate: null,
        endDate: null,
      },
      {
        termId: '2026/2027-T3',
        name: 'Third Term',
        startDate: null,
        endDate: null,
      },
    ],
    isConfigured: false,
    isCurrentTermConfigured: false,
  };
}

/**
 * Validate academic calendar structure and date constraints.
 */
export function validateAcademicCalendar(calendar: unknown): CalendarValidationResult {
  const errors: string[] = [];

  if (!calendar || typeof calendar !== 'object') {
    return {
      valid: false,
      errors: ['Calendar payload must be an object.'],
      isFullyConfigured: false,
      isCurrentTermConfigured: false,
    };
  }

  const { sessionYear, currentTermId, terms } = calendar as Partial<AcademicCalendarSetting>;

  if (!sessionYear || typeof sessionYear !== 'string') {
    errors.push('Academic session year is required.');
  } else {
    const match = sessionYear.trim().match(/^(\d{4})\/(\d{4})$/);
    if (!match) {
      errors.push('Academic session year must follow the format YYYY/YYYY (e.g. 2026/2027).');
    } else {
      const startYear = parseInt(match[1], 10);
      const endYear = parseInt(match[2], 10);
      if (endYear !== startYear + 1) {
        errors.push('Academic session end year must be exactly one year after the start year.');
      }
    }
  }

  if (!Array.isArray(terms) || terms.length !== 3) {
    errors.push('The academic calendar must contain exactly three terms (First Term, Second Term, Third Term).');
    return { valid: false, errors, isFullyConfigured: false, isCurrentTermConfigured: false };
  }

  const expectedSuffixes = ['-T1', '-T2', '-T3'];
  let allDatesConfigured = true;
  const parsedTerms: { termId: string; name: string; start: Date | null; end: Date | null }[] = [];

  for (let i = 0; i < terms.length; i++) {
    const term = terms[i];
    if (!term || typeof term !== 'object') {
      errors.push(`Term definition at index ${i} is invalid.`);
      continue;
    }

    const expectedSuffix = expectedSuffixes[i];
    if (!term.termId || typeof term.termId !== 'string' || !term.termId.endsWith(expectedSuffix)) {
      errors.push(`Term ${i + 1} identifier must end with ${expectedSuffix}.`);
    }

    if (!term.name || typeof term.name !== 'string' || !term.name.trim()) {
      errors.push(`Term ${i + 1} must have a name.`);
    }

    let startDateObj: Date | null = null;
    let endDateObj: Date | null = null;

    if (term.startDate !== null && term.startDate !== undefined && String(term.startDate).trim() !== '') {
      const d = new Date(String(term.startDate).trim());
      if (Number.isNaN(d.getTime())) {
        errors.push(`Start date for ${term.name || term.termId} is not a valid date.`);
      } else {
        startDateObj = d;
      }
    } else {
      allDatesConfigured = false;
    }

    if (term.endDate !== null && term.endDate !== undefined && String(term.endDate).trim() !== '') {
      const d = new Date(String(term.endDate).trim());
      if (Number.isNaN(d.getTime())) {
        errors.push(`End date for ${term.name || term.termId} is not a valid date.`);
      } else {
        endDateObj = d;
      }
    } else {
      allDatesConfigured = false;
    }

    if (startDateObj && endDateObj) {
      if (startDateObj.getTime() >= endDateObj.getTime()) {
        errors.push(`Start date for ${term.name || term.termId} must be earlier than its end date.`);
      }
    }

    parsedTerms.push({
      termId: term.termId,
      name: term.name,
      start: startDateObj,
      end: endDateObj,
    });
  }

  // Check chronological order and non-overlapping terms across all dated terms
  for (let i = 0; i < parsedTerms.length; i++) {
    for (let j = i + 1; j < parsedTerms.length; j++) {
      const earlier = parsedTerms[i];
      const later = parsedTerms[j];

      if (earlier.end && later.start) {
        if (earlier.end.getTime() > later.start.getTime()) {
          errors.push(
            `${earlier.name} end date (${earlier.end.toISOString().slice(0, 10)}) overlaps with ${later.name} start date (${later.start.toISOString().slice(0, 10)}).`
          );
        }
      }

      if (earlier.start && later.start) {
        if (earlier.start.getTime() >= later.start.getTime()) {
          errors.push(
            `${earlier.name} start date must precede ${later.name} start date.`
          );
        }
      }
    }
  }

  // Current term presence check
  if (currentTermId) {
    const found = terms.some((t) => t && t.termId === currentTermId);
    if (!found) {
      errors.push(`The selected current term (${currentTermId}) is not present in the configured calendar.`);
    }
  }

  const currentTermParsed = parsedTerms.find((t) => t.termId === currentTermId);
  const isCurrentTermConfigured = Boolean(
    currentTermParsed &&
    currentTermParsed.start &&
    currentTermParsed.end &&
    currentTermParsed.start.getTime() < currentTermParsed.end.getTime()
  );

  return {
    valid: errors.length === 0,
    errors,
    isFullyConfigured: allDatesConfigured && errors.length === 0,
    isCurrentTermConfigured: isCurrentTermConfigured && errors.length === 0,
  };
}

/**
 * Determine the active term identifier.
 * Checks reference date against configured terms; falls back to explicit currentTermId.
 */
export function resolveActiveTermFromCalendar(
  calendar: AcademicCalendarSetting,
  referenceDate: Date = new Date()
): { termId: string | null; isDeterminedByDate: boolean; error?: string } {
  const validation = validateAcademicCalendar(calendar);
  if (!validation.valid) {
    return { termId: null, isDeterminedByDate: false, error: validation.errors[0] };
  }

  const refTime = referenceDate.getTime();
  const datedTerms = calendar.terms
    .filter((t) => t.startDate && !Number.isNaN(new Date(t.startDate).getTime()))
    .map((t) => ({
      termId: t.termId,
      startDate: new Date(t.startDate!),
      endDate: t.endDate ? new Date(t.endDate) : null,
    }))
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());

  // 1. If currently inside a term's window:
  for (const term of datedTerms) {
    if (term.endDate) {
      if (refTime >= term.startDate.getTime() && refTime <= term.endDate.getTime()) {
        return { termId: term.termId, isDeterminedByDate: true };
      }
    }
  }

  // 2. If after a term's start date, return the latest started term:
  const started = datedTerms.filter((t) => t.startDate.getTime() <= refTime);
  if (started.length > 0) {
    return { termId: started[started.length - 1].termId, isDeterminedByDate: true };
  }

  // 3. Fall back to configured currentTermId
  if (calendar.currentTermId) {
    return { termId: calendar.currentTermId, isDeterminedByDate: false };
  }

  return { termId: null, isDeterminedByDate: false };
}

/**
 * Retrieve the academic calendar setting from the database.
 * If not yet configured, returns the default baseline calendar.
 */
export async function getAcademicCalendar(options?: {
  prismaClient?: typeof prisma;
}): Promise<AcademicCalendarSetting> {
  const db = options?.prismaClient ?? prisma;
  const row = await db.schoolSetting.findUnique({
    where: { key: 'academic_terms' },
  });

  if (!row) {
    return getDefaultAcademicCalendar();
  }

  try {
    const parsed = JSON.parse(row.value);
    const validation = validateAcademicCalendar(parsed);
    if (validation.valid) {
      return {
        sessionYear: parsed.sessionYear || DEFAULT_ACADEMIC_SESSION,
        currentTermId: parsed.currentTermId || DEFAULT_CURRENT_TERM_ID,
        terms: parsed.terms.map((t: AcademicTermConfig) => ({
          termId: t.termId,
          name: t.name,
          startDate: t.startDate || null,
          endDate: t.endDate || null,
        })),
        isConfigured: validation.isFullyConfigured,
        isCurrentTermConfigured: validation.isCurrentTermConfigured,
        updatedAt: row.updatedAt?.toISOString ? row.updatedAt.toISOString() : new Date().toISOString(),
      };
    }
    return getDefaultAcademicCalendar();
  } catch {
    return getDefaultAcademicCalendar();
  }
}

/**
 * Save the academic calendar setting to the database.
 * Strictly requires admin validation.
 */
export async function saveAcademicCalendar(
  input: AcademicCalendarSetting,
  adminUserId: string,
  options?: { prismaClient?: typeof prisma }
): Promise<{ success: boolean; errors?: string[] }> {
  const validation = validateAcademicCalendar(input);
  if (!validation.valid) {
    return { success: false, errors: validation.errors };
  }

  const payload: AcademicCalendarSetting = {
    sessionYear: input.sessionYear.trim(),
    currentTermId: input.currentTermId ? input.currentTermId.trim() : null,
    terms: input.terms.map((t) => ({
      termId: t.termId.trim(),
      name: t.name.trim(),
      startDate: t.startDate && String(t.startDate).trim() ? String(t.startDate).trim() : null,
      endDate: t.endDate && String(t.endDate).trim() ? String(t.endDate).trim() : null,
    })),
    isConfigured: validation.isFullyConfigured,
    isCurrentTermConfigured: validation.isCurrentTermConfigured,
  };

  const serialized = JSON.stringify(payload);
  const db = options?.prismaClient ?? prisma;

  await db.schoolSetting.upsert({
    where: { key: 'academic_terms' },
    create: {
      key: 'academic_terms',
      value: serialized,
    },
    update: {
      value: serialized,
    },
  });

  logEvent({
    level: 'info',
    event: 'admin_academic_calendar_updated',
    actorType: 'admin',
    actorId: adminUserId,
    entityType: 'school_setting',
    entityId: 'academic_terms',
    outcome: 'success',
    details: {
      sessionYear: payload.sessionYear,
      currentTermId: payload.currentTermId,
      isFullyConfigured: validation.isFullyConfigured,
      isCurrentTermConfigured: validation.isCurrentTermConfigured,
    },
  });

  return { success: true };
}

// ==========================================
// Operational Settings (Server-Only Readers)
// ==========================================

export type WeekdayCode = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';

const ALL_WEEKDAY_CODES: WeekdayCode[] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

export interface SchoolHolidayEntry {
  id: string;
  label: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

export interface OperationalSettingsConfig {
  supportEmail: string;
  supportWhatsapp: string;
  frontDeskEmail: string;
  frontDeskWhatsapp: string;
  arrivalWindowStart: string;
  arrivalWindowEnd: string;
  operatingDays: WeekdayCode[];
  schoolHolidays: SchoolHolidayEntry[];
  dailyAiQuestionLimit: number;
  globalAiDailyCap: number;
}

const OPERATIONAL_SETTINGS_KEY = 'operational_settings';

const DEFAULT_OPERATIONAL_SETTINGS: OperationalSettingsConfig = {
  supportEmail: 'schoolpass511@gmail.com',
  supportWhatsapp: '',
  frontDeskEmail: '',
  frontDeskWhatsapp:
    process.env.NEXT_PUBLIC_FRONT_DESK_WHATSAPP || process.env.FRONT_DESK_WHATSAPP || '',
  arrivalWindowStart: '06:30',
  arrivalWindowEnd: '10:00',
  operatingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
  schoolHolidays: [],
  dailyAiQuestionLimit: 20,
  globalAiDailyCap: 200,
};

function isValidOperationalCalendarDate(value: string): boolean {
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

function normalizeOperatingDays(input: unknown): WeekdayCode[] {
  if (!Array.isArray(input)) return DEFAULT_OPERATIONAL_SETTINGS.operatingDays;
  const set = new Set<WeekdayCode>();
  for (const item of input) {
    if (typeof item === 'string' && ALL_WEEKDAY_CODES.includes(item as WeekdayCode)) {
      set.add(item as WeekdayCode);
    }
  }
  const ordered = ALL_WEEKDAY_CODES.filter((d) => set.has(d));
  return ordered.length > 0 ? ordered : DEFAULT_OPERATIONAL_SETTINGS.operatingDays;
}

function normalizeSchoolHolidays(input: unknown): SchoolHolidayEntry[] {
  if (!Array.isArray(input)) return [];
  const valid: SchoolHolidayEntry[] = [];
  for (let i = 0; i < input.length; i += 1) {
    const raw = input[i] as Partial<SchoolHolidayEntry> | null;
    if (!raw || typeof raw !== 'object') continue;
    const label = typeof raw.label === 'string' ? raw.label.trim().slice(0, 80) : '';
    const startDate = typeof raw.startDate === 'string' ? raw.startDate.trim() : '';
    const endDate =
      typeof raw.endDate === 'string' && raw.endDate.trim() ? raw.endDate.trim() : startDate;
    if (
      !label ||
      !isValidOperationalCalendarDate(startDate) ||
      !isValidOperationalCalendarDate(endDate) ||
      startDate > endDate
    ) {
      continue;
    }
    const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `holiday_${i + 1}`;
    valid.push({ id, label, startDate, endDate });
  }
  return valid;
}

/**
 * Internal server-only reader for full OperationalSettingsConfig.
 * Never exposed directly as a Next.js Server Action.
 */
export async function readOperationalSettings(): Promise<OperationalSettingsConfig> {
  try {
    const row = await prisma.schoolSetting.findUnique({
      where: { key: OPERATIONAL_SETTINGS_KEY },
    });
    if (!row) return DEFAULT_OPERATIONAL_SETTINGS;
    const parsed = JSON.parse(row.value) as Partial<OperationalSettingsConfig>;
    return {
      supportEmail:
        typeof parsed.supportEmail === 'string' && parsed.supportEmail.trim()
          ? parsed.supportEmail.trim()
          : DEFAULT_OPERATIONAL_SETTINGS.supportEmail,
      supportWhatsapp:
        typeof parsed.supportWhatsapp === 'string'
          ? parsed.supportWhatsapp.trim()
          : DEFAULT_OPERATIONAL_SETTINGS.supportWhatsapp,
      frontDeskEmail:
        typeof parsed.frontDeskEmail === 'string'
          ? parsed.frontDeskEmail.trim()
          : DEFAULT_OPERATIONAL_SETTINGS.frontDeskEmail,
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
      operatingDays: normalizeOperatingDays(parsed.operatingDays),
      schoolHolidays: normalizeSchoolHolidays(parsed.schoolHolidays),
      dailyAiQuestionLimit:
        typeof parsed.dailyAiQuestionLimit === 'number' && parsed.dailyAiQuestionLimit > 0
          ? parsed.dailyAiQuestionLimit
          : DEFAULT_OPERATIONAL_SETTINGS.dailyAiQuestionLimit,
      globalAiDailyCap:
        typeof parsed.globalAiDailyCap === 'number' &&
        Number.isInteger(parsed.globalAiDailyCap) &&
        parsed.globalAiDailyCap >= 0
          ? parsed.globalAiDailyCap
          : DEFAULT_OPERATIONAL_SETTINGS.globalAiDailyCap,
    };
  } catch {
    return DEFAULT_OPERATIONAL_SETTINGS;
  }
}

/**
 * Public-safe server-only helper returning General School Support contacts.
 */
export async function getPublicSupportContacts(): Promise<{
  supportEmail: string;
  supportWhatsapp: string | null;
}> {
  const settings = await readOperationalSettings();
  const supportEmail =
    settings.supportEmail.trim() || DEFAULT_OPERATIONAL_SETTINGS.supportEmail;
  const supportWhatsapp = settings.supportWhatsapp.trim() || null;
  return { supportEmail, supportWhatsapp };
}

/**
 * Server-only helper returning Front Desk contacts for parent-facing Office/Help flows.
 */
export async function getFrontDeskContacts(): Promise<{
  frontDeskEmail: string | null;
  frontDeskWhatsapp: string | null;
}> {
  const settings = await readOperationalSettings();
  const frontDeskEmail = settings.frontDeskEmail.trim() || null;
  const frontDeskWhatsapp =
    (
      settings.frontDeskWhatsapp ||
      process.env.FRONT_DESK_WHATSAPP ||
      process.env.NEXT_PUBLIC_FRONT_DESK_WHATSAPP ||
      ''
    ).trim() || null;
  return { frontDeskEmail, frontDeskWhatsapp };
}

/**
 * Public-safe server-only helper returning only the configured Front Desk WhatsApp number.
 */
export async function getPublicFrontDeskWhatsapp(): Promise<string | null> {
  const { frontDeskWhatsapp } = await getFrontDeskContacts();
  return frontDeskWhatsapp;
}
