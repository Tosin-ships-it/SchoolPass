import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getCalendarDateUtc,
  isSchoolDay,
  isWithinArrivalWindow,
  getArrivalWindowExpiry,
  getOrCreateDailyArrivalCode,
  validateArrivalCode,
  confirmStudentArrival,
  getStudentArrivalStatus,
  checkRateLimit,
  recordFailedAttempt,
  clearRateLimit,
} from './checkinService.ts';

// Helper to create a comprehensive mock Prisma client for Arrival tests
function createMockArrivalPrisma(initialData = {}) {
  let arrivalCodes = initialData.arrivalCodes || [];
  let parentStudentLinks = initialData.parentStudentLinks || [];
  let arrivalConfirmations = initialData.arrivalConfirmations || [];
  let attendanceRecords = initialData.attendanceRecords || [];
  let schools = initialData.schools || [{ id: 'school_1', name: 'SchoolPass Academy' }];

  return {
    arrivalCode: {
      findUnique: async ({ where }) => {
        const targetDate = where.date.toISOString();
        return arrivalCodes.find((c) => c.date.toISOString() === targetDate) || null;
      },
      upsert: async ({ where, update, create }) => {
        const targetDate = where.date.toISOString();
        const existingIndex = arrivalCodes.findIndex((c) => c.date.toISOString() === targetDate);
        if (existingIndex >= 0) {
          const updated = {
            ...arrivalCodes[existingIndex],
            ...update,
            id: arrivalCodes[existingIndex].id,
          };
          arrivalCodes[existingIndex] = updated;
          return updated;
        } else {
          const created = {
            id: `code_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            ...create,
          };
          arrivalCodes.push(created);
          return created;
        }
      },
    },
    parentStudent: {
      findUnique: async ({ where }) => {
        const { parentId, studentId } = where.parentId_studentId;
        return (
          parentStudentLinks.find(
            (l) => l.parentId === parentId && l.studentId === studentId
          ) || null
        );
      },
    },
    arrivalConfirmation: {
      findUnique: async ({ where }) => {
        const { studentId, date } = where.studentId_date;
        const targetDate = date.toISOString();
        return (
          arrivalConfirmations.find(
            (a) => a.studentId === studentId && a.date.toISOString() === targetDate
          ) || null
        );
      },
      create: async ({ data }) => {
        const record = {
          id: `arr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          ...data,
          createdAt: new Date(),
        };
        arrivalConfirmations.push(record);
        return record;
      },
    },
    attendanceRecord: {
      findUnique: async ({ where }) => {
        const { studentId, date } = where.studentId_date;
        const targetDate = date.toISOString();
        return (
          attendanceRecords.find(
            (r) => r.studentId === studentId && r.date.toISOString() === targetDate
          ) || null
        );
      },
      create: async ({ data }) => {
        const record = {
          id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        attendanceRecords.push(record);
        return record;
      },
      update: async ({ where, data }) => {
        const idx = attendanceRecords.findIndex((r) => r.id === where.id);
        if (idx >= 0) {
          attendanceRecords[idx] = { ...attendanceRecords[idx], ...data, updatedAt: new Date() };
          return attendanceRecords[idx];
        }
        throw new Error('AttendanceRecord not found');
      },
    },
    school: {
      findFirst: async () => schools[0] || null,
      create: async ({ data }) => {
        const s = { id: 'school_1', ...data };
        schools.push(s);
        return s;
      },
    },
    _state: {
      arrivalCodes,
      arrivalConfirmations,
      attendanceRecords,
    },
  };
}

describe('SchoolPass Daily Arrival Check-in: PRD v6 & Addendum v6.1 Implementation', () => {
  // Test dates (2026-11-27 is a Friday, UTC+1 Lagos time)
  // 07:30 AM in Lagos (UTC+1) is 06:30 AM UTC
  const SCHOOL_DAY_WINDOW_OPEN = new Date('2026-11-27T06:30:00.000Z'); // 7:30 AM Lagos (within window)
  const SCHOOL_DAY_EARLY = new Date('2026-11-27T05:00:00.000Z');       // 6:00 AM Lagos (before 6:30)
  const SCHOOL_DAY_LATE = new Date('2026-11-27T10:00:00.000Z');        // 11:00 AM Lagos (after 10:00)
  const WEEKEND_DAY = new Date('2026-11-28T07:30:00.000Z');            // Saturday

  describe('1. Calendar Date, School Day & Arrival Window Rules', () => {
    it('normalizes UTC calendar date to midnight according to Lagos timezone', () => {
      const dateUtc = getCalendarDateUtc(SCHOOL_DAY_WINDOW_OPEN);
      assert.strictEqual(dateUtc.getUTCFullYear(), 2026);
      assert.strictEqual(dateUtc.getUTCMonth(), 10); // November (0-indexed)
      assert.strictEqual(dateUtc.getUTCDate(), 27);
      assert.strictEqual(dateUtc.getUTCHours(), 0);
      assert.strictEqual(dateUtc.getUTCMinutes(), 0);
    });

    it('identifies weekdays as school days and weekends as non-school days', () => {
      assert.strictEqual(isSchoolDay(SCHOOL_DAY_WINDOW_OPEN), true); // Friday
      assert.strictEqual(isSchoolDay(WEEKEND_DAY), false);           // Saturday
    });

    it('enforces arrival window between 6:30 AM and 10:00 AM Lagos time', () => {
      assert.strictEqual(isWithinArrivalWindow(SCHOOL_DAY_WINDOW_OPEN), true);
      assert.strictEqual(isWithinArrivalWindow(SCHOOL_DAY_EARLY), false);
      assert.strictEqual(isWithinArrivalWindow(SCHOOL_DAY_LATE), false);
    });

    it('calculates arrival window expiry timestamp at exactly 10:00 AM Lagos time (09:00 AM UTC)', () => {
      const dateOnly = getCalendarDateUtc(SCHOOL_DAY_WINDOW_OPEN);
      const expiry = getArrivalWindowExpiry(dateOnly);
      // 10:00 AM Lagos is 09:00 AM UTC
      assert.strictEqual(expiry.getUTCHours(), 9);
      assert.strictEqual(expiry.getUTCMinutes(), 0);
    });
  });

  describe('2. Staff Daily School Arrival Code Generation & Regeneration', () => {
    it('generates a single shared daily arrival code with QR token and 6-digit manual fallback code', async () => {
      const mockPrisma = createMockArrivalPrisma();
      const codeData = await getOrCreateDailyArrivalCode({
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });

      assert.ok(codeData.id);
      assert.ok(codeData.qrToken);
      assert.strictEqual(codeData.qrToken.length, 32); // 128-bit hex
      assert.ok(/^\d{6}$/.test(codeData.manualCode));   // 6-digit numeric
      assert.ok(codeData.qrSvg.includes('<svg'));
      assert.strictEqual(codeData.isSchoolDay, true);
      assert.strictEqual(codeData.isWithinArrivalWindow, true);
    });

    it('retrieves the existing daily code when called repeatedly without regenerate flag', async () => {
      const mockPrisma = createMockArrivalPrisma();
      const first = await getOrCreateDailyArrivalCode({
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });

      const second = await getOrCreateDailyArrivalCode({
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });

      assert.strictEqual(second.id, first.id);
      assert.strictEqual(second.qrToken, first.qrToken);
      assert.strictEqual(second.manualCode, first.manualCode);
    });

    it('allows staff to regenerate the daily arrival code replacing the active code', async () => {
      const mockPrisma = createMockArrivalPrisma();
      const original = await getOrCreateDailyArrivalCode({
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });

      const regenerated = await getOrCreateDailyArrivalCode({
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
        regenerate: true,
      });

      assert.ok(regenerated.qrToken);
      assert.ok(regenerated.manualCode);
      // The regenerated code has new tokens
      assert.notStrictEqual(regenerated.qrToken, original.qrToken);
    });
  });

  describe('3. Code Validation Rules (QR and Manual Fallback)', () => {
    it('validates a matching QR token and matching 6-digit manual code', async () => {
      const mockPrisma = createMockArrivalPrisma();
      const codeData = await getOrCreateDailyArrivalCode({
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });

      // Valid QR code
      const qrRes = await validateArrivalCode(codeData.qrToken, 'QR', {
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });
      assert.strictEqual(qrRes.valid, true);

      // Valid QR code with SP: prefix
      const qrPrefixRes = await validateArrivalCode(`SP:${codeData.qrToken}`, 'QR', {
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });
      assert.strictEqual(qrPrefixRes.valid, true);

      // Valid manual 6-digit code
      const manualRes = await validateArrivalCode(codeData.manualCode, 'MANUAL_CODE', {
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });
      assert.strictEqual(manualRes.valid, true);
    });

    it('rejects an incorrect code with friendly error message', async () => {
      const mockPrisma = createMockArrivalPrisma();
      await getOrCreateDailyArrivalCode({
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });

      const badRes = await validateArrivalCode('999999', 'MANUAL_CODE', {
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });
      assert.strictEqual(badRes.valid, false);
      assert.ok(badRes.error?.includes('not valid'));
    });

    it('rejects validation on non-school days', async () => {
      const mockPrisma = createMockArrivalPrisma();
      const res = await validateArrivalCode('123456', 'MANUAL_CODE', {
        prismaClient: mockPrisma,
        now: WEEKEND_DAY,
      });
      assert.strictEqual(res.valid, false);
      assert.strictEqual(res.error, 'There is no school today.');
    });

    it('rejects validation outside arrival hours (after 10:00 AM)', async () => {
      const mockPrisma = createMockArrivalPrisma();
      const res = await validateArrivalCode('123456', 'MANUAL_CODE', {
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_LATE,
      });
      assert.strictEqual(res.valid, false);
      assert.ok(res.error?.includes('arrival window is closed'));
    });
  });

  describe('4. Server-Side Arrival Confirmation & Duplicate Idempotency', () => {
    const parentId = 'parent_1';
    const studentId = 'student_1';

    const validLink = {
      id: 'ps_1',
      parentId,
      studentId,
      student: {
        id: studentId,
        name: 'Bolanle Adeleke',
        studentNumber: 'SP-2026-0001',
        className: 'Primary 2',
        leftAt: null,
      },
    };

    it('successfully confirms arrival, creates ArrivalConfirmation and AttendanceRecord (PRESENT, PARENT_CONFIRMATION)', async () => {
      const mockPrisma = createMockArrivalPrisma({
        parentStudentLinks: [validLink],
      });

      const codeData = await getOrCreateDailyArrivalCode({
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });

      const result = await confirmStudentArrival({
        parentId,
        studentId,
        code: codeData.qrToken,
        method: 'QR',
        options: {
          prismaClient: mockPrisma,
          now: SCHOOL_DAY_WINDOW_OPEN,
        },
      });

      assert.strictEqual(result.success, true);
      assert.strictEqual(result.status, 200);
      assert.strictEqual(result.isAlreadyConfirmed, false);
      assert.ok(result.arrival);
      assert.strictEqual(result.arrival.status, 'CONFIRMED');

      // Check AttendanceRecord created with source: PARENT_CONFIRMATION
      const attRecord = mockPrisma._state.attendanceRecords[0];
      assert.ok(attRecord);
      assert.strictEqual(attRecord.status, 'PRESENT');
      assert.strictEqual(attRecord.source, 'PARENT_CONFIRMATION');
    });

    it('handles duplicate arrival confirmation cleanly without throwing error or duplicating records', async () => {
      const mockPrisma = createMockArrivalPrisma({
        parentStudentLinks: [validLink],
      });

      const codeData = await getOrCreateDailyArrivalCode({
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });

      // First confirmation
      const res1 = await confirmStudentArrival({
        parentId,
        studentId,
        code: codeData.qrToken,
        method: 'QR',
        options: {
          prismaClient: mockPrisma,
          now: SCHOOL_DAY_WINDOW_OPEN,
        },
      });
      assert.strictEqual(res1.success, true);
      assert.strictEqual(res1.isAlreadyConfirmed, false);

      // Second attempt with manual code
      const res2 = await confirmStudentArrival({
        parentId,
        studentId,
        code: codeData.manualCode,
        method: 'MANUAL_CODE',
        options: {
          prismaClient: mockPrisma,
          now: SCHOOL_DAY_WINDOW_OPEN,
        },
      });

      assert.strictEqual(res2.success, true);
      assert.strictEqual(res2.status, 200);
      assert.strictEqual(res2.isAlreadyConfirmed, true);
      assert.ok(res2.message?.includes('already confirmed'));

      // Total arrival confirmations must still be 1
      assert.strictEqual(mockPrisma._state.arrivalConfirmations.length, 1);
    });

    it('rejects confirmation if parent is not linked to student (403 Access Denied)', async () => {
      const mockPrisma = createMockArrivalPrisma({
        parentStudentLinks: [], // Unlinked
      });

      const codeData = await getOrCreateDailyArrivalCode({
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });

      const result = await confirmStudentArrival({
        parentId,
        studentId,
        code: codeData.qrToken,
        method: 'QR',
        options: {
          prismaClient: mockPrisma,
          now: SCHOOL_DAY_WINDOW_OPEN,
        },
      });

      assert.strictEqual(result.success, false);
      assert.strictEqual(result.status, 403);
      assert.ok(result.error?.includes('Access denied'));
    });

    it('preserves existing STAFF attendance record without overwriting it (source of truth rule)', async () => {
      const dateOnly = getCalendarDateUtc(SCHOOL_DAY_WINDOW_OPEN);
      const mockPrisma = createMockArrivalPrisma({
        parentStudentLinks: [validLink],
        attendanceRecords: [
          {
            id: 'att_staff_1',
            studentId,
            date: dateOnly,
            time: new Date('2026-11-27T06:00:00.000Z'),
            status: 'PRESENT',
            source: 'STAFF',
          },
        ],
      });

      const codeData = await getOrCreateDailyArrivalCode({
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });

      await confirmStudentArrival({
        parentId,
        studentId,
        code: codeData.qrToken,
        method: 'QR',
        options: {
          prismaClient: mockPrisma,
          now: SCHOOL_DAY_WINDOW_OPEN,
        },
      });

      // Attendance record must still be source: STAFF
      const attRecord = mockPrisma._state.attendanceRecords[0];
      assert.strictEqual(attRecord.source, 'STAFF');
    });

    it('rate-limits invalid manual code attempts after 5 failures', async () => {
      const testRateLimitKey = 'test_rate_limit_parent';
      clearRateLimit(testRateLimitKey);

      for (let i = 0; i < 4; i++) {
        recordFailedAttempt(testRateLimitKey);
        const rl = checkRateLimit(testRateLimitKey);
        assert.strictEqual(rl.isBlocked, false);
      }

      // 5th failed attempt blocks
      recordFailedAttempt(testRateLimitKey);
      const blockedRl = checkRateLimit(testRateLimitKey);
      assert.strictEqual(blockedRl.isBlocked, true);
      assert.strictEqual(blockedRl.remainingAttempts, 0);

      clearRateLimit(testRateLimitKey);
    });
  });

  describe('5. Student Arrival Status Lookup', () => {
    const parentId = 'parent_1';
    const studentId = 'student_1';

    const validLink = {
      id: 'ps_1',
      parentId,
      studentId,
      student: {
        id: studentId,
        name: 'Bolanle Adeleke',
        studentNumber: 'SP-2026-0001',
        className: 'Primary 2',
      },
    };

    it('returns confirmed: false when student has not yet checked in today', async () => {
      const mockPrisma = createMockArrivalPrisma({
        parentStudentLinks: [validLink],
      });

      const status = await getStudentArrivalStatus(studentId, parentId, {
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });

      assert.strictEqual(status.success, true);
      assert.strictEqual(status.confirmed, false);
      assert.strictEqual(status.isSchoolDay, true);
      assert.strictEqual(status.isWithinArrivalWindow, true);
    });

    it('returns confirmed: true and formatted check-in time when student has checked in', async () => {
      const dateOnly = getCalendarDateUtc(SCHOOL_DAY_WINDOW_OPEN);
      const mockPrisma = createMockArrivalPrisma({
        parentStudentLinks: [validLink],
        arrivalConfirmations: [
          {
            id: 'arr_1',
            studentId,
            parentId,
            schoolId: 'school_1',
            date: dateOnly,
            time: SCHOOL_DAY_WINDOW_OPEN,
            method: 'QR',
            status: 'CONFIRMED',
          },
        ],
      });

      const status = await getStudentArrivalStatus(studentId, parentId, {
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });

      assert.strictEqual(status.success, true);
      assert.strictEqual(status.confirmed, true);
      assert.ok(status.arrival);
      assert.strictEqual(status.arrival.method, 'QR');
      assert.ok(status.arrival.timeFormatted);
    });

    it('denies arrival status with 403 for departed students (leftAt set)', async () => {
      const mockPrisma = createMockArrivalPrisma({
        parentStudentLinks: [
          {
            ...validLink,
            student: {
              ...validLink.student,
              leftAt: new Date('2026-09-01T00:00:00.000Z'),
            },
          },
        ],
      });

      const status = await getStudentArrivalStatus(studentId, parentId, {
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });

      assert.strictEqual(status.success, false);
      assert.strictEqual(status.status, 403);
      assert.strictEqual(status.confirmed, false);
    });

    it('respects configured arrivalWindowStart/End, operatingDays, and schoolHolidays from operational_settings', async () => {
      const configuredSettings = {
        arrivalWindowStart: '07:00',
        arrivalWindowEnd: '08:30',
        operatingDays: ['MON', 'TUE', 'WED', 'THU', 'SAT'],
        schoolHolidays: [
          { id: 'h1', label: 'Founders Day', startDate: '2026-11-28', endDate: '2026-11-28' },
          { id: 'h2', label: 'Break', startDate: '2026-12-01', endDate: '2026-12-03' },
        ],
      };

      const basePrisma = createMockArrivalPrisma({ parentStudentLinks: [validLink] });
      basePrisma.schoolSetting = {
        findUnique: async ({ where }) =>
          where?.key === 'operational_settings'
            ? { key: 'operational_settings', value: JSON.stringify(configuredSettings) }
            : null,
      };

      // Friday 2026-11-27 07:30 Lagos is NOT in operatingDays
      const fridayStatus = await getStudentArrivalStatus(studentId, parentId, {
        prismaClient: basePrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });
      assert.strictEqual(fridayStatus.isSchoolDay, false);

      // Saturday 2026-11-28 is in operatingDays, but is a single-day holiday
      const holidayStatus = await getStudentArrivalStatus(studentId, parentId, {
        prismaClient: basePrisma,
        now: WEEKEND_DAY,
      });
      assert.strictEqual(holidayStatus.isSchoolDay, false);

      // Wednesday 2026-12-02 07:30 Lagos is inside the Dec 1-3 holiday range
      const rangeHolidayStatus = await getStudentArrivalStatus(studentId, parentId, {
        prismaClient: basePrisma,
        now: new Date('2026-12-02T06:30:00.000Z'),
      });
      assert.strictEqual(rangeHolidayStatus.isSchoolDay, false);

      // Monday 2026-11-30 07:30 Lagos (06:30 UTC) is an operating day & inside 07:00-08:30
      const mondayOpen = new Date('2026-11-30T06:30:00.000Z');
      const codeData = await getOrCreateDailyArrivalCode({
        prismaClient: basePrisma,
        now: mondayOpen,
      });
      assert.strictEqual(codeData.isSchoolDay, true);
      assert.strictEqual(codeData.isWithinArrivalWindow, true);
      assert.strictEqual(codeData.formattedWindow, '7:00 AM – 8:30 AM');

      // Monday 2026-11-30 09:00 Lagos (08:00 UTC) is outside configured 07:00-08:30 window
      const mondayLate = new Date('2026-11-30T08:00:00.000Z');
      const lateValidation = await validateArrivalCode(codeData.manualCode, 'MANUAL_CODE', {
        prismaClient: basePrisma,
        now: mondayLate,
      });
      assert.strictEqual(lateValidation.valid, false);
      assert.match(lateValidation.error, /7:00 AM and 8:30 AM/);
    });

    it('persists manual arrival code rate limits in Prisma RateLimit across cold starts and clears on success', async () => {
      const rateLimitStore = new Map();
      const mockPrisma = createMockArrivalPrisma({ parentStudentLinks: [validLink] });
      mockPrisma.rateLimit = {
        findUnique: async ({ where }) => rateLimitStore.get(where.key) ?? null,
        upsert: async ({ where, create, update }) => {
          const existing = rateLimitStore.get(where.key);
          const record = existing
            ? { ...existing, ...update, key: where.key }
            : { ...create, key: where.key };
          rateLimitStore.set(where.key, record);
          return record;
        },
        delete: async ({ where }) => {
          rateLimitStore.delete(where.key);
        },
        deleteMany: async ({ where }) => {
          rateLimitStore.delete(where.key);
        },
      };

      const codeData = await getOrCreateDailyArrivalCode({
        prismaClient: mockPrisma,
        now: SCHOOL_DAY_WINDOW_OPEN,
      });

      for (let i = 0; i < 5; i += 1) {
        const res = await confirmStudentArrival({
          parentId,
          studentId,
          code: '000000',
          method: 'MANUAL_CODE',
          options: { prismaClient: mockPrisma, now: SCHOOL_DAY_WINDOW_OPEN },
        });
        assert.strictEqual(res.status, 400);
      }

      const blockedRes = await confirmStudentArrival({
        parentId,
        studentId,
        code: codeData.manualCode,
        method: 'MANUAL_CODE',
        options: { prismaClient: mockPrisma, now: SCHOOL_DAY_WINDOW_OPEN },
      });
      assert.strictEqual(blockedRes.status, 429);

      // After 16 minutes, block expires and valid manual code succeeds & clears counter
      const afterExpiry = new Date(SCHOOL_DAY_WINDOW_OPEN.getTime() + 16 * 60 * 1000);
      const okRes = await confirmStudentArrival({
        parentId,
        studentId,
        code: codeData.manualCode,
        method: 'MANUAL_CODE',
        options: { prismaClient: mockPrisma, now: afterExpiry },
      });
      assert.strictEqual(okRes.status, 200);
      assert.strictEqual(rateLimitStore.size, 0);
    });
  });
});
