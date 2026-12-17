import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildParentAttendanceHistory,
  parseAttendanceDateUtc,
  loadAttendanceSheet,
  recordStaffAttendance,
} from './records.ts';

function createMockAttendanceDb(initial = {}) {
  const students = initial.students || [];
  const attendanceRecords = initial.attendanceRecords || [];
  const arrivalConfirmations = initial.arrivalConfirmations || [];

  return {
    student: {
      findMany: async ({ where }) => {
        return students.filter((s) => {
          if (where?.leftAt === null && s.leftAt !== null) return false;
          if (where?.id?.in && !where.id.in.includes(s.id)) return false;
          return true;
        });
      },
    },
    attendanceRecord: {
      findMany: async ({ where }) => {
        return attendanceRecords.filter((r) => {
          const sameDate = r.date.getTime() === where.date.getTime();
          const inStudents = !where?.studentId?.in || where.studentId.in.includes(r.studentId);
          return sameDate && inStudents;
        });
      },
      upsert: async ({ where, create, update }) => {
        const key = where.studentId_date;
        const idx = attendanceRecords.findIndex(
          (r) => r.studentId === key.studentId && r.date.getTime() === key.date.getTime()
        );
        if (idx >= 0) {
          attendanceRecords[idx] = {
            ...attendanceRecords[idx],
            ...update,
          };
          return attendanceRecords[idx];
        }
        const created = {
          id: `att_${attendanceRecords.length + 1}`,
          ...create,
        };
        attendanceRecords.push(created);
        return created;
      },
    },
    arrivalConfirmation: {
      findMany: async ({ where }) => {
        return arrivalConfirmations.filter((c) => {
          const sameDate = c.date.getTime() === where.date.getTime();
          const inStudents = !where?.studentId?.in || where.studentId.in.includes(c.studentId);
          return sameDate && inStudents;
        });
      },
    },
    _state: { attendanceRecords },
  };
}

describe('Staff Attendance Recording (RULES_ATTENDANCE & PRD Addendum §2.1)', () => {
  const NOW = new Date('2026-12-01T10:00:00.000Z'); // Tuesday in Lagos

  it('normalizes dates to UTC midnight and blocks future dates', () => {
    const today = parseAttendanceDateUtc('2026-12-01', NOW);
    assert.equal(today.valid, true);
    assert.equal(today.isFutureDate, false);
    assert.equal(today.isSchoolDay, true);
    assert.equal(today.dateUtc.toISOString(), '2026-12-01T00:00:00.000Z');

    const future = parseAttendanceDateUtc('2026-12-02', NOW);
    assert.equal(future.valid, true);
    assert.equal(future.isFutureDate, true);

    const weekend = parseAttendanceDateUtc('2026-11-29', NOW);
    assert.equal(weekend.valid, true);
    assert.equal(weekend.isSchoolDay, false);
  });

  it('shows unresolved students as status: null and retains parent confirmation time marker', async () => {
    const dateUtc = new Date('2026-12-01T00:00:00.000Z');
    const mockDb = createMockAttendanceDb({
      students: [
        { id: 'stu_1', studentNumber: 'SP-2026-0001', name: 'Arabella Olabisi', className: 'Primary 2', leftAt: null },
        { id: 'stu_2', studentNumber: 'SP-2026-0002', name: 'Chinedu Okafor', className: 'Primary 2', leftAt: null },
        { id: 'stu_3', studentNumber: 'SP-2026-0003', name: 'Former Student', className: 'Primary 2', leftAt: new Date() },
      ],
      arrivalConfirmations: [
        { studentId: 'stu_1', date: dateUtc, time: new Date('2026-12-01T06:45:00.000Z') },
      ],
      attendanceRecords: [
        {
          id: 'att_1',
          studentId: 'stu_1',
          date: dateUtc,
          time: new Date('2026-12-01T06:45:00.000Z'),
          status: 'PRESENT',
          source: 'PARENT_CONFIRMATION',
          recordedByStaffId: null,
        },
      ],
    });

    const sheet = await loadAttendanceSheet({ dateIso: '2026-12-01', prismaClient: mockDb, now: NOW });
    assert.equal(sheet.counts.total, 2, 'Excludes departed students');
    assert.equal(sheet.counts.present, 1);
    assert.equal(sheet.counts.absent, 0);
    assert.equal(sheet.counts.unresolved, 1);

    const s1 = sheet.rows.find((r) => r.studentId === 'stu_1');
    const s2 = sheet.rows.find((r) => r.studentId === 'stu_2');
    assert.ok(s1);
    assert.ok(s2);
    assert.equal(s1.source, 'PARENT_CONFIRMATION');
    assert.ok(s1.parentConfirmedTime, 'Parent confirmation time should be displayed');
    assert.equal(s2.status, null, 'Unresolved student must remain null, never auto-ABSENT');
  });

  it('staff mark overrides PARENT_CONFIRMATION with source STAFF while preserving arrival time or null', async () => {
    const dateUtc = new Date('2026-12-01T00:00:00.000Z');
    const mockDb = createMockAttendanceDb({
      students: [
        { id: 'stu_1', studentNumber: 'SP-2026-0001', name: 'Arabella Olabisi', className: 'Primary 2', leftAt: null },
        { id: 'stu_2', studentNumber: 'SP-2026-0002', name: 'Chinedu Okafor', className: 'Primary 2', leftAt: null },
      ],
      arrivalConfirmations: [
        { studentId: 'stu_1', date: dateUtc, time: new Date('2026-12-01T06:45:00.000Z') },
      ],
      attendanceRecords: [
        {
          id: 'att_1',
          studentId: 'stu_1',
          date: dateUtc,
          time: new Date('2026-12-01T06:45:00.000Z'),
          status: 'PRESENT',
          source: 'PARENT_CONFIRMATION',
          recordedByStaffId: null,
        },
      ],
    });

    const res1 = await recordStaffAttendance({
      studentIds: ['stu_1'],
      dateIso: '2026-12-01',
      status: 'ABSENT',
      staffUserId: 'staff_1',
      actorRole: 'staff',
      prismaClient: mockDb,
      now: NOW,
    });
    assert.equal(res1.success, true);

    const res2 = await recordStaffAttendance({
      studentIds: ['stu_2'],
      dateIso: '2026-12-01',
      status: 'PRESENT',
      staffUserId: 'staff_1',
      actorRole: 'admin',
      prismaClient: mockDb,
      now: NOW,
    });
    assert.equal(res2.success, true);

    const rec1 = mockDb._state.attendanceRecords.find((r) => r.studentId === 'stu_1');
    const rec2 = mockDb._state.attendanceRecords.find((r) => r.studentId === 'stu_2');
    assert.ok(rec1);
    assert.ok(rec2);
    assert.equal(rec1.source, 'STAFF');
    assert.equal(rec1.status, 'ABSENT');
    assert.ok(rec1.time instanceof Date, 'Retains parent confirmation time when one exists');
    assert.equal(rec2.source, 'STAFF');
    assert.equal(rec2.status, 'PRESENT');
    assert.equal(rec2.time, null, 'Staff entry without arrival confirmation leaves time null');
  });

  it('rejects future dates and invalid attendance statuses', async () => {
    const mockDb = createMockAttendanceDb({
      students: [{ id: 'stu_1', studentNumber: 'SP-2026-0001', name: 'Test', className: 'JSS 1', leftAt: null }],
    });

    const futureRes = await recordStaffAttendance({
      studentIds: ['stu_1'],
      dateIso: '2026-12-02',
      status: 'PRESENT',
      staffUserId: 'staff_1',
      actorRole: 'staff',
      prismaClient: mockDb,
      now: NOW,
    });
    assert.equal(futureRes.success, false);
    assert.match(futureRes.error || '', /future date/i);

    const badStatusRes = await recordStaffAttendance({
      studentIds: ['stu_1'],
      dateIso: '2026-12-01',
      status: 'LATE',
      staffUserId: 'staff_1',
      actorRole: 'staff',
      prismaClient: mockDb,
      now: NOW,
    });
    assert.equal(badStatusRes.success, false);
  });

  it('7. buildParentAttendanceHistory: fills unresolved past weekdays as UNRESOLVED without weekends, future dates, or counting them as ABSENT', () => {
    // Reference: Wed 2026-09-09 12:00 UTC (1:00 PM Lagos)
    const refNow = new Date('2026-09-09T12:00:00Z');
    const result = buildParentAttendanceHistory({
      now: refNow,
      currentTermId: 'term_1',
      terms: [
        { termId: 'term_1', startDate: '2026-09-04', endDate: '2026-12-10' }, // Fri Sep 4 -> Wed Sep 9 (Fri, Mon, Tue, Wed = 4 weekdays; skips Sat Sep 5, Sun Sep 6, future days)
        { termId: 'term_2', startDate: '2027-01-11', endDate: '2027-04-02' }, // Future term skipped
      ],
      records: [
        {
          id: 'att_1',
          date: '2026-09-04T00:00:00.000Z',
          time: '2026-09-04T06:45:00.000Z',
          status: 'PRESENT',
          source: 'PARENT_CONFIRMATION',
        },
        {
          id: 'att_2',
          date: '2026-09-08T00:00:00.000Z',
          time: null,
          status: 'ABSENT',
          source: 'STAFF',
        },
      ],
    });

    assert.equal(result.presentCount, 1);
    assert.equal(result.absentCount, 1);
    // Expected weekdays: Sep 9 (UNRESOLVED), Sep 8 (ABSENT), Sep 7 (UNRESOLVED), Sep 4 (PRESENT)
    assert.equal(result.records.length, 4);
    assert.deepEqual(
      result.records.map((r) => ({ date: r.date.slice(0, 10), status: r.status })),
      [
        { date: '2026-09-09', status: 'UNRESOLVED' },
        { date: '2026-09-08', status: 'ABSENT' },
        { date: '2026-09-07', status: 'UNRESOLVED' },
        { date: '2026-09-04', status: 'PRESENT' },
      ]
    );
  });

  it('8. buildParentAttendanceHistory: returns recorded rows only when term calendar dates are unconfigured', () => {
    const result = buildParentAttendanceHistory({
      now: new Date('2026-09-09T12:00:00Z'),
      currentTermId: null,
      terms: [],
      records: [
        {
          id: 'att_only',
          date: '2026-09-08T00:00:00.000Z',
          time: null,
          status: 'PRESENT',
          source: 'STAFF',
        },
      ],
    });

    assert.equal(result.presentCount, 1);
    assert.equal(result.absentCount, 0);
    assert.equal(result.records.length, 1);
    assert.equal(result.records[0].status, 'PRESENT');
  });
});
