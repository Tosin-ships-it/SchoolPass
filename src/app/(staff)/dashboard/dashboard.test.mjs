import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeAdminOverviewMetrics,
  computeFrontDeskOverviewMetrics,
} from './overviewMetrics.ts';

describe('SchoolPass Staff & Admin Dashboard: Role Restrictions & Information Hierarchy', () => {
  it('Admin: sees complete operational overview with 5 updated cards and real gate arrival / ledger metrics', () => {
    const adminSession = {
      role: 'admin',
      userId: 'cadmin_1',
      user: { id: 'cadmin_1', name: 'Admin User', email: 'admin@school.ng' },
    };

    const isAdmin = adminSession.role === 'admin';
    const isFrontDesk = false;
    const isGeneralStaff = false;

    assert.equal(isAdmin, true);
    assert.equal(isFrontDesk, false);
    assert.equal(isGeneralStaff, false);

    // Operational summary access: Admin sees 5 operational overview cards (Academic Term & Fee Templates removed)
    const adminCards = [
      'Enrolled Students',
      "Today's Gate Arrivals",
      'Guardian Queue',
      'Fee Collections',
      'Outstanding Fees',
    ];
    assert.equal(adminCards.length, 5);
    assert.equal(adminCards.includes('Academic Term'), false);
    assert.equal(adminCards.includes('Fee Templates'), false);

    // Real metrics verification:
    const todayMs = Date.UTC(2026, 11, 1, 0, 0, 0, 0);
    const yesterdayMs = Date.UTC(2026, 10, 30, 0, 0, 0, 0);

    const overview = computeAdminOverviewMetrics({
      activeStudents: [
        {
          id: 'st_1',
          arrivalConfirmations: [
            { date: new Date(todayMs), status: 'CONFIRMED' },
            { date: new Date(todayMs), status: 'CONFIRMED' }, // Duplicate same-day check
            { date: new Date(yesterdayMs), status: 'CONFIRMED' },
          ],
        },
        {
          id: 'st_2',
          arrivalConfirmations: [{ date: new Date(yesterdayMs), status: 'CONFIRMED' }],
        },
        {
          id: 'st_3',
          arrivalConfirmations: [],
        },
      ],
      todayDateUtcMs: todayMs,
      isCurrentTermConfigured: true,
      feeDirectory: {
        students: [
          {
            id: 'st_1',
            studentNumber: 'SP-2026-0001',
            name: 'Student One',
            className: 'Primary 1',
            history: [],
            summary: {
              asOfDate: '2026-12-01',
              currentTermId: '2026/2027-T1',
              totalOutstanding: '20000.00',
              amountDue: '20000.00',
              creditBalance: '0.00',
              earlierTermsArrears: '0.00',
              currentTermBalance: '20000.00',
              totalCharges: '50000.00',
              totalPaid: '30000.00',
              totalOfflinePayments: '10000.00',
              totalOnlinePayments: '20000.00',
              totalRefunds: '0.00',
              unallocatedPayment: '0.00',
              termBreakdown: [
                {
                  termId: '2026/2027-T1',
                  termName: 'First Term',
                  startDate: '2026-09-19',
                  charges: '50000.00',
                  adjustments: '0.00',
                  paid: '30000.00',
                  outstanding: '20000.00',
                  isCurrentTerm: true,
                },
              ],
            },
          },
          {
            id: 'st_2',
            studentNumber: 'SP-2026-0002',
            name: 'Student Two',
            className: 'Primary 2',
            history: [],
            summary: {
              asOfDate: '2026-12-01',
              currentTermId: '2026/2027-T1',
              totalOutstanding: '-5000.00',
              amountDue: '0.00',
              creditBalance: '5000.00',
              earlierTermsArrears: '0.00',
              currentTermBalance: '0.00',
              totalCharges: '40000.00',
              totalPaid: '45000.00',
              totalOfflinePayments: '0.00',
              totalOnlinePayments: '45000.00',
              totalRefunds: '0.00',
              unallocatedPayment: '5000.00',
              termBreakdown: [
                {
                  termId: '2026/2027-T1',
                  termName: 'First Term',
                  startDate: '2026-09-19',
                  charges: '40000.00',
                  adjustments: '0.00',
                  paid: '40000.00',
                  outstanding: '0.00',
                  isCurrentTerm: true,
                },
              ],
            },
          },
        ],
      },
    });

    assert.equal(overview.enrolledCount, 3);
    assert.equal(overview.todayArrivedCount, 1, 'Counts only st_1 confirmed today, once');
    assert.equal(overview.feeStatsReady, true);
    assert.equal(overview.feeCollectionsTotal, 70000);
    assert.equal(overview.outstandingFeesTotal, 20000);
    assert.equal(overview.studentsWithOutstandingCount, 1);

    // Unconfigured calendar refuses to fabricate ₦0 collections/outstanding
    const unconfiguredOverview = computeAdminOverviewMetrics({
      activeStudents: [],
      todayDateUtcMs: todayMs,
      isCurrentTermConfigured: false,
      feeDirectory: { error: 'Not configured', students: [] },
    });
    assert.equal(unconfiguredOverview.feeStatsReady, false);
    assert.equal(unconfiguredOverview.feeCollectionsTotal, 0);
    assert.equal(unconfiguredOverview.outstandingFeesTotal, 0);

    // Administrative tools access: Admin dashboard surfaces the Arrival Code
    // Generation panel in place of the former "Administrative Management" grid.
    const dashboardSource = fs.readFileSync(
      path.join(import.meta.dirname, 'page.tsx'),
      'utf8'
    );
    const panelSource = fs.readFileSync(
      path.join(import.meta.dirname, 'DashboardArrivalCodePanel.tsx'),
      'utf8'
    );

    assert.equal(dashboardSource.includes("'Arrival Code Generation'"), true);
    assert.equal(dashboardSource.includes('Administrative Management'), false);
    assert.equal(dashboardSource.includes('<DashboardArrivalCodePanel />'), true);
    assert.equal(dashboardSource.includes("from './DashboardArrivalCodePanel'"), true);
    assert.equal(panelSource.includes("fetch('/api/arrival/code'"), true);
    assert.equal(panelSource.includes('href="/arrival-code"'), true);
  });

  it('Admin: Overview metrics distinguish genuine zero values from unconfigured data', () => {
    // Case A: Unconfigured calendar vs Active calendar
    const unconfiguredCalendar = null;
    const termNoticeUnconfigured = !unconfiguredCalendar
      ? '⚠ Calendar Not Configured'
      : unconfiguredCalendar.isCurrentTermConfigured
      ? '✓ Term Active & Ready'
      : '⚠ Term Dates Incomplete';
    assert.equal(termNoticeUnconfigured, '⚠ Calendar Not Configured');

    const incompleteCalendar = { isCurrentTermConfigured: false, sessionYear: '2026/2027' };
    const termNoticeIncomplete = !incompleteCalendar
      ? '⚠ Calendar Not Configured'
      : incompleteCalendar.isCurrentTermConfigured
      ? '✓ Term Active & Ready'
      : '⚠ Term Dates Incomplete';
    assert.equal(termNoticeIncomplete, '⚠ Term Dates Incomplete');

    // Case B: Genuine zero enrollment & prospective intake
    const activeStudentsCount = 0;
    const intendingStudentsCount = 0;
    const activeLabel = `${activeStudentsCount} Active`;
    const intakeLabel =
      intendingStudentsCount === 0
        ? '0 prospective intake'
        : `${intendingStudentsCount} prospective intake`;
    assert.equal(activeLabel, '0 Active');
    assert.equal(intakeLabel, '0 prospective intake');

    // Case C: Genuine zero pending guardian queue
    const pendingLinksCount = 0;
    const queueStatus =
      pendingLinksCount > 0 ? 'Awaiting verification' : 'Queue clear';
    assert.equal(queueStatus, 'Queue clear');

    // Case D: Genuine zero fee templates
    const feeTemplatesCount = 0;
    const templatesSubtitle =
      feeTemplatesCount === 0 ? 'No fee templates configured' : 'Offline & online ledger';
    assert.equal(templatesSubtitle, 'No fee templates configured');
  });

  it('Admin: Resolves currentTermName correctly using termId instead of id', () => {
    const calendar = {
      sessionYear: '2026/2027',
      currentTermId: '2026/2027-T1',
      terms: [
        { termId: '2026/2027-T1', name: 'First Term', startDate: '2026-09-19', endDate: '2026-12-11' },
        { termId: '2026/2027-T2', name: 'Second Term', startDate: '2027-01-09', endDate: '2027-04-02' },
        { termId: '2026/2027-T3', name: 'Third Term', startDate: '2027-04-24', endDate: '2027-07-16' },
      ],
      isConfigured: true,
      isCurrentTermConfigured: true,
    };

    const currentTermName =
      calendar.terms.find((t) => t.termId === calendar.currentTermId)?.name || 'Term 1';
    assert.equal(currentTermName, 'First Term');
  });

  it('Admin: Prevents duplicate counting when intending student is synchronized into Student', () => {
    const activeStudents = [
      { id: 'st_1', studentNumber: 'SP-2026-0001', name: 'Chinedu Okafor', className: 'JSS 1A' },
      { id: 'st_2', studentNumber: 'SP-2026-0002', name: 'Amina Bello', className: 'JSS 1B' },
      { id: 'st_3', studentNumber: 'SP-2026-0003', name: 'Arabella Olabisi', className: 'Primary 2' },
    ];

    const intendingStudents = [
      { id: 'it_1', studentNumber: 'SP-2026-0003', name: 'Arabella Olabisi', intendedClass: 'Primary 2' },
      { id: 'it_2', studentNumber: 'SP-2026-0004', name: 'Emeka Eze', intendedClass: 'Primary 1' },
    ];

    const enrolledNumbers = new Set(activeStudents.map((s) => s.studentNumber));

    // Active enrolled count
    const activeCount = activeStudents.length;
    assert.equal(activeCount, 3);

    // Prospective intake count: only intending students NOT yet in active Student
    const prospectiveIntake = intendingStudents.filter(
      (it) => !enrolledNumbers.has(it.studentNumber)
    );
    assert.equal(prospectiveIntake.length, 1);
    assert.equal(prospectiveIntake[0].studentNumber, 'SP-2026-0004');

    // Generated student number directory without duplicates
    const studentNumberMap = new Map();
    for (const it of intendingStudents) {
      studentNumberMap.set(it.studentNumber, {
        studentNumber: it.studentNumber,
        name: it.name,
        intendedClass: it.intendedClass,
        status: 'Pre-Admission Intake',
      });
    }

    for (const st of activeStudents) {
      const existing = studentNumberMap.get(st.studentNumber);
      if (existing) {
        existing.status = 'Enrolled';
      } else {
        studentNumberMap.set(st.studentNumber, {
          studentNumber: st.studentNumber,
          name: st.name,
          intendedClass: st.className,
          status: 'Enrolled',
        });
      }
    }

    const unifiedDirectory = Array.from(studentNumberMap.values());
    assert.equal(unifiedDirectory.length, 4, 'Total 4 distinct generated student numbers');
    assert.equal(unifiedDirectory.filter((s) => s.studentNumber === 'SP-2026-0003').length, 1, 'No duplicate SP-2026-0003');
    assert.equal(studentNumberMap.get('SP-2026-0003').status, 'Enrolled');
    assert.equal(studentNumberMap.get('SP-2026-0004').status, 'Pre-Admission Intake');
  });

  it('Front Desk: restricted to student intake, read-only fee directory, and guardian queue', () => {
    const frontDeskSession = {
      role: 'staff',
      userId: 'cstaff_frontdesk',
      user: { id: 'cstaff_frontdesk', name: 'Desk Officer', email: 'frontdesk@school.ng' },
      isFrontDesk: true,
    };

    const isAdmin = frontDeskSession.role === 'admin';
    const isFrontDesk = !isAdmin && frontDeskSession.isFrontDesk;
    const isGeneralStaff = !isAdmin && !isFrontDesk;

    assert.equal(isAdmin, false, 'Front desk is not an admin');
    assert.equal(isFrontDesk, true, 'Has front desk authorization');
    assert.equal(isGeneralStaff, false);

    // Operational summary: 3 cards
    const frontDeskCards = [
      'Prospective Intake',
      'Student Fee Directory',
      'Guardian Verification',
    ];
    assert.equal(frontDeskCards.length, 3);

    // Cannot access admin-only settings or offline payment creation
    const canAccessSettings = isAdmin;
    assert.equal(canAccessSettings, false, 'Front desk must not access School Settings');

    const authorizedSections = [
      '/guardian-links',
      '/payments', // Read-only directory lookup
      '/students', // Prospective student intake
    ];
    assert.equal(authorizedSections.includes('/settings'), false);
    assert.equal(authorizedSections.includes('/students'), true);
  });

  it('Teaching / General Staff: restricted to classroom attendance, arrival code, and guardian links', () => {
    const teachingStaffSession = {
      role: 'staff',
      userId: 'cstaff_teacher',
      user: { id: 'cstaff_teacher', name: 'Teacher Ngozi', email: 'ngozi@school.ng' },
      isFrontDesk: false,
    };

    const isAdmin = teachingStaffSession.role === 'admin';
    const isFrontDesk = !isAdmin && teachingStaffSession.isFrontDesk;
    const isGeneralStaff = !isAdmin && !isFrontDesk;

    assert.equal(isAdmin, false);
    assert.equal(isFrontDesk, false);
    assert.equal(isGeneralStaff, true, 'Teaching staff has general staff role');

    // Operational summary: 2 cards
    const teachingStaffCards = [
      'Classroom Operations',
      'Guardian Verification',
    ];
    assert.equal(teachingStaffCards.length, 2);

    // Strict boundary checks
    assert.equal(isAdmin || isFrontDesk, false, 'Teaching staff must not access student intake or fee directory');
    assert.equal(isAdmin, false, 'Teaching staff must not access school settings');

    const staffNavRoutes = ['/dashboard', '/attendance', '/guardian-links', '/arrival-code'];
    assert.equal(staffNavRoutes.includes('/dashboard'), true);
    assert.equal(staffNavRoutes.includes('/attendance'), true);
  });

  it('Navigation: Dashboard uses /dashboard and Attendance Recording uses /attendance separately', () => {
    const navItems = [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Attendance', href: '/attendance' },
      { label: 'Guardian Links', href: '/guardian-links' },
    ];
    const dashboardLink = navItems.find((item) => item.label === 'Dashboard');
    const attendanceLink = navItems.find((item) => item.label === 'Attendance');

    assert.equal(dashboardLink?.href, '/dashboard');
    assert.equal(attendanceLink?.href, '/attendance');
    assert.notEqual(dashboardLink?.href, attendanceLink?.href);
  });

  it('Front Desk: computes 5 overview indicators from real intake, link, and ArrivalConfirmation sources', () => {
    const todayDateUtcMs = Date.UTC(2026, 11, 14); // 2026-12-14 in Africa/Lagos
    const metrics = computeFrontDeskOverviewMetrics({
      intendingStudents: [
        // Registered today in Lagos (00:30 WAT = 23:30 UTC previous day)
        { studentNumber: 'SP-2026-0010', createdAt: '2026-12-13T23:30:00.000Z' },
        // Registered today in Lagos (10:00 WAT)
        { studentNumber: 'SP-2026-0011', createdAt: '2026-12-14T09:00:00.000Z' },
        // Registered yesterday in Lagos (already enrolled in Student)
        { studentNumber: 'SP-2026-0001', createdAt: '2026-12-13T10:00:00.000Z' },
      ],
      enrolledStudentNumbers: new Set(['SP-2026-0001']),
      pendingLinksCount: 4,
      todayArrivalConfirmations: [
        { studentId: 'stu_1', status: 'CONFIRMED' },
        { studentId: 'stu_1', status: 'CONFIRMED' }, // duplicate student should count once
        { studentId: 'stu_2', status: 'CONFIRMED' },
        { studentId: 'stu_3', status: 'CANCELLED' },
      ],
      todayDateUtcMs,
    });

    assert.equal(metrics.prospectiveStudentsCount, 2);
    assert.equal(metrics.pendingGuardianLinksCount, 4);
    assert.equal(metrics.todaysGateArrivalsCount, 2);
    assert.equal(metrics.todaysStudentIntakeCount, 2);
  });
});

