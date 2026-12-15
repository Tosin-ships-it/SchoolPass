import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_ACTIVITY_PAGE_SIZE,
  buildAdminRecentActivity,
  buildFrontDeskRecentActivity,
  buildTeachingStaffRecentActivity,
  paginateAdminActivity,
} from './recentActivity.ts';

describe('Admin Dashboard: Recent Activity Builder', () => {
  it('includes all five operational event categories sorted newest first', () => {
    const items = buildAdminRecentActivity({
      intendingStudents: [
        {
          id: 'int_1',
          studentNumber: 'SP-2026-0010',
          name: 'Tunde Bakare',
          intendedClass: 'JSS 1',
          createdAt: '2026-12-01T08:00:00.000Z',
          registeredBy: { name: 'Front Desk' },
        },
      ],
      approvedLinks: [
        {
          id: 'lnk_1',
          reviewedAt: '2026-12-01T09:00:00.000Z',
          createdAt: '2026-12-01T07:30:00.000Z',
          parent: { name: 'Bisi Bakare' },
          student: { name: 'Tunde Bakare', studentNumber: 'SP-2026-0010' },
          reviewedByStaff: { name: 'Folake Davies' },
        },
      ],
      payments: [
        {
          id: 'pay_1',
          amount: '50000.00',
          status: 'SUCCESSFUL',
          internalReference: 'SP-TX-101',
          createdAt: '2026-12-01T09:15:00.000Z',
          verifiedAt: '2026-12-01T09:16:00.000Z',
          student: { name: 'Tunde Bakare', studentNumber: 'SP-2026-0010' },
        },
      ],
      offlinePayments: [
        {
          id: 'off_1',
          amount: '25000.00',
          createdAt: '2026-12-01T09:30:00.000Z',
          student: { name: 'Arabella Olabisi', studentNumber: 'SP-2026-0003' },
          createdByStaff: { name: 'Folake Davies' },
        },
      ],
      attendanceRecords: [
        {
          id: 'att_1',
          date: '2026-12-01T00:00:00.000Z',
          status: 'PRESENT',
          source: 'STAFF',
          createdAt: '2026-12-01T09:45:00.000Z',
          student: { name: 'Tunde Bakare', studentNumber: 'SP-2026-0010' },
          recordedByStaff: { name: 'Teacher Ngozi' },
        },
      ],
      arrivalCodes: [
        {
          id: 'code_1',
          date: '2026-12-01T00:00:00.000Z',
          createdAt: '2026-12-01T06:15:00.000Z',
          expiresAt: '2026-12-01T09:00:00.000Z',
        },
      ],
      gateCodeError: {
        timestamp: '2026-12-01T10:00:00.000Z',
        message: 'Failed to regenerate daily arrival code.',
      },
    });

    assert.equal(items.length, 7);
    assert.equal(items[0].category, 'GATE_CODE');
    assert.equal(items[0].outcome, 'error');
    assert.equal(items[0].statusLabel, 'Error');

    assert.equal(items[1].category, 'ATTENDANCE');
    assert.equal(items[1].title, 'Attendance Recorded');

    assert.equal(items[2].category, 'PAYMENT');
    assert.equal(items[2].title, 'Offline Payment Recorded');

    assert.equal(items[3].category, 'PAYMENT');
    assert.equal(items[3].title, 'Online Payment Recorded');

    assert.equal(items[4].category, 'GUARDIAN_LINK');
    assert.equal(items[4].statusLabel, 'Approved');

    assert.equal(items[5].category, 'STUDENT_NUMBER');
    assert.equal(items[5].statusLabel, 'Generated');

    assert.equal(items[6].category, 'GATE_CODE');
    assert.equal(items[6].statusLabel, 'Success');
  });

  it('deduplicates student numbers present in both IntendingStudent and Student', () => {
    const items = buildAdminRecentActivity({
      intendingStudents: [
        {
          id: 'int_1',
          studentNumber: 'SP-2026-0001',
          name: 'Chioma Adeyemi',
          intendedClass: 'Primary 1',
          createdAt: '2026-12-01T08:00:00.000Z',
        },
      ],
      students: [
        {
          id: 'stu_1',
          studentNumber: 'SP-2026-0001',
          name: 'Chioma Adeyemi',
          className: 'Primary 1',
          createdAt: '2026-12-01T08:05:00.000Z',
        },
      ],
    });

    assert.equal(items.length, 1);
    assert.equal(items[0].id, 'intake-int_1');
  });

  it('returns empty array when no activity exists', () => {
    const items = buildAdminRecentActivity({});
    assert.deepEqual(items, []);
  });

  it('paginates recent activity at 10 items per page and clamps invalid pages', () => {
    assert.equal(ADMIN_ACTIVITY_PAGE_SIZE, 10);

    const mockItems = Array.from({ length: 23 }, (_, idx) => ({
      id: `item_${idx + 1}`,
      category: 'PAYMENT',
      title: `Activity ${idx + 1}`,
      detail: 'Test detail',
      timestamp: '2026-12-01T10:00:00.000Z',
      formattedTimestamp: '1 Dec 2026 · 11:00 AM',
      statusLabel: 'Paid',
      outcome: 'success',
      href: '/payments',
    }));

    const page1 = paginateAdminActivity(mockItems, 1);
    assert.equal(page1.currentPage, 1);
    assert.equal(page1.totalPages, 3);
    assert.equal(page1.pageItems.length, 10);
    assert.equal(page1.startItem, 1);
    assert.equal(page1.endItem, 10);
    assert.equal(page1.pageItems[0].id, 'item_1');

    const page2 = paginateAdminActivity(mockItems, 2);
    assert.equal(page2.currentPage, 2);
    assert.equal(page2.pageItems.length, 10);
    assert.equal(page2.startItem, 11);
    assert.equal(page2.endItem, 20);
    assert.equal(page2.pageItems[0].id, 'item_11');

    const page3 = paginateAdminActivity(mockItems, 3);
    assert.equal(page3.currentPage, 3);
    assert.equal(page3.pageItems.length, 3);
    assert.equal(page3.startItem, 21);
    assert.equal(page3.endItem, 23);
    assert.equal(page3.pageItems[0].id, 'item_21');

    // Clamps out-of-range page numbers
    const clampedHigh = paginateAdminActivity(mockItems, 99);
    assert.equal(clampedHigh.currentPage, 3);
    const clampedLow = paginateAdminActivity(mockItems, 0);
    assert.equal(clampedLow.currentPage, 1);
  });

  it('builds Front Desk-scoped activity with registrations, link requests/approvals, and gate arrivals only', () => {
    const items = buildFrontDeskRecentActivity({
      intendingStudents: [
        {
          id: 'int_1',
          studentNumber: 'SP-2026-0015',
          name: 'Tunde Balogun',
          intendedClass: 'Primary 2',
          createdAt: '2026-12-14T08:00:00.000Z',
          registeredBy: { name: 'Amaka Obi' },
        },
      ],
      linkRequests: [
        {
          id: 'req_1',
          status: 'PENDING',
          createdAt: '2026-12-14T08:30:00.000Z',
          parent: { name: 'Kemi Balogun' },
          student: { name: 'Tunde Balogun', studentNumber: 'SP-2026-0015' },
        },
        {
          id: 'req_2',
          status: 'APPROVED',
          reviewedAt: '2026-12-14T09:00:00.000Z',
          createdAt: '2026-12-14T08:15:00.000Z',
          parent: { name: 'Chidi Okafor' },
          student: { name: 'Ada Okafor', studentNumber: 'SP-2026-0002' },
          reviewedByStaff: { name: 'Amaka Obi' },
        },
      ],
      arrivalConfirmations: [
        {
          id: 'arr_1',
          date: '2026-12-14T00:00:00.000Z',
          time: '2026-12-14T09:15:00.000Z',
          method: 'QR',
          status: 'CONFIRMED',
          createdAt: '2026-12-14T09:15:00.000Z',
          student: { name: 'Ada Okafor', studentNumber: 'SP-2026-0002' },
          parent: { name: 'Chidi Okafor' },
        },
      ],
    });

    assert.equal(items.length, 4);
    assert.equal(items[0].title, 'Gate Arrival Confirmed');
    assert.equal(items[0].statusLabel, 'Confirmed');
    assert.equal(items[1].title, 'Guardian Link Approved');
    assert.equal(items[2].title, 'Guardian Link Requested');
    assert.equal(items[2].statusLabel, 'Pending');
    assert.equal(items[3].title, 'Student Registered');
    assert.equal(items.some((item) => item.category === 'PAYMENT'), false);
  });

  it('builds Teaching Staff-scoped activity with attendance, gate arrivals/codes, and guardian links only', () => {
    const items = buildTeachingStaffRecentActivity({
      attendanceRecords: [
        {
          id: 'att_1',
          date: '2026-12-15T00:00:00.000Z',
          status: 'PRESENT',
          source: 'STAFF',
          createdAt: '2026-12-15T08:15:00.000Z',
          student: { name: 'Ada Okafor' },
          recordedByStaff: { name: 'Teacher Ngozi' },
        },
      ],
      linkRequests: [
        {
          id: 'req_1',
          status: 'PENDING',
          createdAt: '2026-12-15T07:50:00.000Z',
          parent: { name: 'Chidi Okafor' },
          student: { name: 'Ada Okafor', studentNumber: 'SP-2026-0002' },
        },
      ],
      arrivalConfirmations: [
        {
          id: 'arr_1',
          date: '2026-12-15T00:00:00.000Z',
          time: '2026-12-15T07:45:00.000Z',
          method: 'QR',
          status: 'CONFIRMED',
          createdAt: '2026-12-15T07:45:00.000Z',
          student: { name: 'Ada Okafor', studentNumber: 'SP-2026-0002' },
          parent: { name: 'Chidi Okafor' },
        },
      ],
      arrivalCodes: [
        {
          id: 'code_1',
          date: '2026-12-15T00:00:00.000Z',
          createdAt: '2026-12-15T06:30:00.000Z',
        },
      ],
    });

    assert.equal(items.length, 4);
    assert.equal(items[0].category, 'ATTENDANCE');
    assert.equal(items[0].title, 'Attendance Recorded');
    assert.equal(items[1].category, 'GUARDIAN_LINK');
    assert.equal(items[2].category, 'GATE_CODE');
    assert.equal(items[2].title, 'Gate Arrival Confirmed');
    assert.equal(items[3].category, 'GATE_CODE');
    assert.equal(items[3].title, 'Gate Code Generated');
    assert.equal(items.some((item) => item.category === 'PAYMENT' || item.category === 'STUDENT_NUMBER'), false);
  });
});
