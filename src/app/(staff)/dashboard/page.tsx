import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession, assertFrontDeskAccess, getIntendingStudents } from '@/lib/auth';
import { getAcademicCalendar } from '@/lib/attendance/calendar';
import { getLagosTodayIso, loadAttendanceSheet } from '@/lib/attendance/records';
import { getCalendarDateUtc, isSchoolDay } from '@/lib/arrival/checkinService';
import { loadFeeDirectory } from '@/lib/payments/offline';
import { prisma } from '@/lib/db';
import { StaffNav } from './StaffNav';
import {
  computeAdminOverviewMetrics,
  computeFrontDeskOverviewMetrics,
  formatNgnAmount,
  type AdminOverviewMetrics,
  type FrontDeskOverviewMetrics,
} from './overviewMetrics';
import {
  loadAdminRecentActivity,
  loadFrontDeskRecentActivity,
  loadTeachingStaffRecentActivity,
  type AdminRecentActivityItem,
} from './recentActivity';
import { DashboardArrivalCodePanel } from './DashboardArrivalCodePanel';
import { RecentActivitySection } from './RecentActivitySection';
import { StudentNumberTable } from './StudentNumberTable';
import type { IntakeStudentItem, IntakeStatus, IntakeStudentGuardian } from './fuzzySearch';

export const metadata: Metadata = {
  title: 'Staff Dashboard | SchoolPass',
  description: 'Operational school management dashboard for teachers, front-desk officers, and administrators.',
};

export default async function StaffDashboardPage() {
  const session = await getSession();

  if (!session || (session.role !== 'staff' && session.role !== 'admin')) {
    redirect('/auth?view=login&returnUrl=/dashboard');
  }

  const frontDeskAccess = await assertFrontDeskAccess();
  const isAdmin = session.role === 'admin';
  const isFrontDesk = !isAdmin && frontDeskAccess.authorized;
  const isGeneralStaff = !isAdmin && !isFrontDesk;

  // Retrieve reliable, role-specific metrics with safe error handling
  let calendar = null;
  let activeStudentsCount = 0;
  let intendingStudentsCount = 0;
  let pendingLinksCount = 0;
  let intendingStudentsWithStatus: IntakeStudentItem[] = [];
  let recentActivity: AdminRecentActivityItem[] = [];
  const isSchoolDayToday = isSchoolDay();
  let adminOverview: AdminOverviewMetrics = {
    enrolledCount: 0,
    todayArrivedCount: 0,
    feeStatsReady: false,
    feeCollectionsTotal: 0,
    outstandingFeesTotal: 0,
    studentsWithOutstandingCount: 0,
  };
  let frontDeskOverview: FrontDeskOverviewMetrics = {
    prospectiveStudentsCount: 0,
    pendingGuardianLinksCount: 0,
    todaysGateArrivalsCount: 0,
    todaysStudentIntakeCount: 0,
  };
  let frontDeskExtras = {
    totalStudents: 0,
    presentCount: 0,
    absentCount: 0,
    unresolvedCount: 0,
  };
  let teachingOverview = {
    totalStudents: 0,
    presentCount: 0,
    absentCount: 0,
    unresolvedCount: 0,
    todayArrivedCount: 0,
    openReportsCount: 0,
  };

  try {
    if (isAdmin) {
      const [calRes, activeStudents, allIntending, linksCount, feeDirectory, activityItems] =
        await Promise.all([
          getAcademicCalendar().catch(() => null),
          prisma.student
            .findMany({
              where: { leftAt: null },
              include: {
                guardians: {
                  include: {
                    parent: {
                      select: { id: true, name: true, email: true, emailVerifiedAt: true },
                    },
                  },
                },
                linkRequests: {
                  include: {
                    parent: {
                      select: { id: true, name: true, email: true },
                    },
                  },
                  orderBy: { createdAt: 'desc' },
                },
                feeEntries: {
                  select: { id: true, type: true, amount: true, createdAt: true },
                  orderBy: { createdAt: 'desc' },
                },
                payments: {
                  where: { status: 'SUCCESSFUL' },
                  select: { id: true, amount: true, createdAt: true },
                  orderBy: { createdAt: 'desc' },
                },
                attendanceRecords: {
                  select: { id: true, status: true, date: true },
                  orderBy: { date: 'desc' },
                },
                arrivalConfirmations: {
                  select: { id: true, date: true, time: true, status: true, createdAt: true },
                  orderBy: { createdAt: 'desc' },
                },
              },
              orderBy: { createdAt: 'desc' },
            })
            .catch(() => []),
          getIntendingStudents().catch(() => []),
          prisma.studentLinkRequest
            .count({ where: { status: 'PENDING' } })
            .catch(() => 0),
          loadFeeDirectory().catch(() => null),
          loadAdminRecentActivity(50).catch(() => []),
        ]);

      calendar = calRes;
      activeStudentsCount = activeStudents.length;
      pendingLinksCount = linksCount;
      recentActivity = activityItems;

      const todayUtc = getCalendarDateUtc();
      adminOverview = computeAdminOverviewMetrics({
        activeStudents,
        todayDateUtcMs: todayUtc.getTime(),
        feeDirectory,
        isCurrentTermConfigured: Boolean(calRes?.isCurrentTermConfigured),
      });

      // Track enrolled student numbers to prevent duplicate counting
      const enrolledNumbers = new Set(activeStudents.map((s) => s.studentNumber));

      // Prospective intake: intending students who have not yet been synchronised into Student
      const prospectiveIntake = allIntending.filter(
        (it) => !enrolledNumbers.has(it.studentNumber)
      );
      intendingStudentsCount = prospectiveIntake.length;

      // Unify officially generated student numbers from both IntendingStudent and Student
      // without duplicating synchronised students
      const studentNumberMap = new Map<string, IntakeStudentItem>();

      const feeCurrencyFormatter = new Intl.NumberFormat('en-NG', {
        style: 'currency',
        currency: 'NGN',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      });

      // 1. Add all intending intake records (unclaimed prospective intakes)
      for (const it of allIntending) {
        studentNumberMap.set(it.studentNumber, {
          id: it.id,
          studentNumber: it.studentNumber,
          name: it.name,
          intendedClass: it.intendedClass,
          sessionYear: it.sessionYear,
          createdAt: it.createdAt,
          registeredByName: it.registeredByName ?? null,
          guardianName: it.guardianName ?? null,
          guardianPhone: it.guardianPhone ?? null,
          guardianEmail: it.guardianEmail ?? null,
          notes: it.notes ?? null,
          status: 'Pre-Admission Intake',
          isClaimed: false,
        });
      }

      // 2. Merge active enrolled students into the directory (claimed student numbers)
      for (const st of activeStudents) {
        const existing = studentNumberMap.get(st.studentNumber);
        let status: IntakeStatus = 'Enrolled';
        if (st.guardians && st.guardians.length > 0) {
          status = 'Enrolled & Linked';
        } else if (
          st.linkRequests &&
          st.linkRequests.some((r) => r.status === 'PENDING')
        ) {
          status = 'Verification Pending';
        }

        // Calculate fee metrics
        let totalChargesNum = 0;
        let totalPaidNum = 0;
        let lastPaymentDate: string | null = null;

        for (const entry of st.feeEntries || []) {
          const amt = Number(entry.amount);
          if (entry.type === 'CHARGE' || entry.type === 'ADJUSTMENT') {
            totalChargesNum += amt;
          } else if (entry.type === 'OFFLINE_PAYMENT') {
            totalPaidNum += amt;
            if (!lastPaymentDate && entry.createdAt) {
              lastPaymentDate = new Date(entry.createdAt).toISOString();
            }
          }
        }

        for (const payment of st.payments || []) {
          const amt = Number(payment.amount);
          totalPaidNum += amt;
          if (!lastPaymentDate && payment.createdAt) {
            lastPaymentDate = new Date(payment.createdAt).toISOString();
          }
        }

        const outstandingBalanceNum = totalChargesNum - totalPaidNum;
        const feeStatusLabel: 'Settled' | 'Outstanding' | 'No Charges Assigned' =
          totalChargesNum === 0
            ? 'No Charges Assigned'
            : outstandingBalanceNum <= 0
              ? 'Settled'
              : 'Outstanding';

        // Check-ins & Classroom Attendance
        const arrivalCheckinsCount = st.arrivalConfirmations?.length || 0;
        const lastCheckinDate = st.arrivalConfirmations?.[0]
          ? new Date(st.arrivalConfirmations[0].date).toISOString()
          : null;

        const attendanceTotalCount = st.attendanceRecords?.length || 0;
        const attendancePresentCount =
          st.attendanceRecords?.filter((r) => r.status === 'PRESENT').length || 0;

        // Guardians
        const guardians: IntakeStudentGuardian[] = (st.guardians || []).map((g) => ({
          id: g.parent.id,
          name: g.parent.name,
          email: g.parent.email,
          isVerified: !!g.parent.emailVerifiedAt,
        }));
        const pendingLinkCount =
          st.linkRequests?.filter((r) => r.status === 'PENDING').length || 0;

        studentNumberMap.set(st.studentNumber, {
          id: st.id,
          studentNumber: st.studentNumber,
          name: st.name,
          intendedClass: st.className || existing?.intendedClass || 'Unassigned',
          sessionYear: existing?.sessionYear || calRes?.sessionYear || '2026/2027',
          createdAt: st.createdAt,
          registeredByName: existing?.registeredByName ?? null,
          guardianName:
            guardians.length > 0
              ? guardians.map((g) => g.name).join(', ')
              : existing?.guardianName ?? null,
          guardianPhone: existing?.guardianPhone ?? null,
          guardianEmail:
            guardians.length > 0
              ? guardians[0].email
              : existing?.guardianEmail ?? null,
          notes: existing?.notes ?? null,
          status,
          isClaimed: true,

          totalCharges: feeCurrencyFormatter.format(totalChargesNum),
          totalPaid: feeCurrencyFormatter.format(totalPaidNum),
          outstandingBalance: feeCurrencyFormatter.format(
            Math.max(0, outstandingBalanceNum)
          ),
          feeStatusLabel,
          lastPaymentDate,

          arrivalCheckinsCount,
          lastCheckinDate,
          attendancePresentCount,
          attendanceTotalCount,

          guardians,
          pendingLinkCount,
        });
      }

      // Sort by generation / creation date descending
      intendingStudentsWithStatus = Array.from(studentNumberMap.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } else if (isFrontDesk) {
      const todayUtc = getCalendarDateUtc();
      const [
        allIntending,
        linksCount,
        enrolledStudents,
        todayArrivals,
        fdActivity,
        attendanceSheet,
      ] = await Promise.all([
        getIntendingStudents().catch(() => []),
        prisma.studentLinkRequest
          .count({ where: { status: 'PENDING' } })
          .catch(() => 0),
        prisma.student
          .findMany({ where: { leftAt: null }, select: { studentNumber: true } })
          .catch(() => []),
        prisma.arrivalConfirmation
          .findMany({
            where: { date: todayUtc, status: 'CONFIRMED' },
            select: { studentId: true, status: true },
          })
          .catch(() => []),
        loadFrontDeskRecentActivity(30).catch(() => []),
        loadAttendanceSheet({ dateIso: getLagosTodayIso() }).catch(() => null),
      ]);

      const enrolledNumbers = new Set(enrolledStudents.map((s) => s.studentNumber));
      frontDeskOverview = computeFrontDeskOverviewMetrics({
        intendingStudents: allIntending,
        enrolledStudentNumbers: enrolledNumbers,
        pendingLinksCount: linksCount,
        todayArrivalConfirmations: todayArrivals,
        todayDateUtcMs: todayUtc.getTime(),
      });
      frontDeskExtras = {
        totalStudents: attendanceSheet?.counts.total ?? 0,
        presentCount: attendanceSheet?.counts.present ?? 0,
        absentCount: attendanceSheet?.counts.absent ?? 0,
        unresolvedCount: attendanceSheet?.counts.unresolved ?? 0,
      };
      intendingStudentsCount = frontDeskOverview.prospectiveStudentsCount;
      pendingLinksCount = frontDeskOverview.pendingGuardianLinksCount;
      recentActivity = fdActivity;
    } else {
      const todayUtc = getCalendarDateUtc();
      const [
        linksCount,
        attendanceSheet,
        todayArrivals,
        teachingActivity,
        openReportsCount,
      ] = await Promise.all([
        prisma.studentLinkRequest
          .count({ where: { status: 'PENDING' } })
          .catch(() => 0),
        loadAttendanceSheet({ dateIso: getLagosTodayIso() }).catch(() => null),
        prisma.arrivalConfirmation
          .findMany({
            where: { date: todayUtc, status: 'CONFIRMED' },
            select: { studentId: true },
          })
          .catch(() => []),
        loadTeachingStaffRecentActivity(30).catch(() => []),
        prisma.answerReport
          .count({ where: { status: 'OPEN' } })
          .catch(() => 0),
      ]);
      pendingLinksCount = linksCount;
      const uniqueArrivedIds = new Set(todayArrivals.map((a) => a.studentId));
      teachingOverview = {
        totalStudents: attendanceSheet?.counts.total ?? 0,
        presentCount: attendanceSheet?.counts.present ?? 0,
        absentCount: attendanceSheet?.counts.absent ?? 0,
        unresolvedCount: attendanceSheet?.counts.unresolved ?? 0,
        todayArrivedCount: uniqueArrivedIds.size,
        openReportsCount,
      };
      recentActivity = teachingActivity;
    }
  } catch {
    // Graceful fallback for database read issues
  }

  const roleBadgeText = isAdmin
    ? 'Administrator'
    : isFrontDesk
      ? 'Front Desk'
      : 'Teaching Staff';

  const roleDescription = isAdmin
    ? 'Executive school administration, fee ledger control, academic calendar, and staff access management.'
    : isFrontDesk
      ? 'Manage student intake, guardian verification, gate arrivals, and front-desk enquiries.'
      : 'Daily student attendance recording, gate arrival code display, and guardian verification.';

  const currentTermName =
    calendar?.terms.find((t) => t.termId === calendar.currentTermId)?.name ||
    'First Term';

  return (
    <div
      style={{
        minHeight: '100dvh',
        backgroundColor: 'var(--color-roles-background)',
        color: 'var(--color-roles-on-background)',
        padding: '24px 20px 48px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '1040px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        {/* ========================================================
            1. HEADER & NAVIGATION
            ======================================================== */}
        <StaffNav
          staffName={session.user.name}
          staffEmail={session.user.email}
          roleBadgeText={roleBadgeText}
          isAdmin={isAdmin}
          isFrontDesk={isFrontDesk}
        />

        {/* ========================================================
            2. WELCOME & ROLE CONTEXT BANNER
            ======================================================== */}
        <section
          aria-labelledby="staff-welcome-heading"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
        >
          <h1
            id="staff-welcome-heading"
            style={{
              fontFamily: 'var(--typography-headline-small-fontfamily)',
              fontSize: 'var(--typography-headline-small-fontsize)',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface)',
              margin: 0,
            }}
          >
            Welcome, {session.user.name}
          </h1>
          <p
            style={{
              fontFamily: 'var(--typography-body-medium-fontfamily)',
              fontSize: 'var(--typography-body-medium-fontsize)',
              color: 'var(--color-roles-on-surface-variant)',
              margin: '4px 0 0',
            }}
          >
            {isAdmin
              ? 'Your school\u2019s operational overview, administration and management.'
              : roleDescription}
          </p>
        </section>

        {/* ========================================================
            3. OPERATIONAL OVERVIEW SUMMARY (VERIFIED DATA ONLY)
            ======================================================== */}
        <section
          aria-labelledby="operations-summary-heading"
          style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <h2
              id="operations-summary-heading"
              style={{
                fontFamily: 'var(--typography-title-medium-fontfamily)',
                fontSize: 'var(--typography-title-medium-fontsize)',
                fontWeight: 700,
                color: 'var(--color-roles-on-surface)',
                margin: 0,
              }}
            >
              Operational Overview
            </h2>

            {/* Compact Academic Term Contextual Label (Admin) */}
            {isAdmin && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '6px 12px',
                  borderRadius: '999px',
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  boxShadow: 'var(--effect-soft-shadow)',
                  fontSize: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    color: 'var(--color-roles-on-surface)',
                    fontWeight: 600,
                  }}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ color: 'var(--color-roles-primary)', flexShrink: 0 }}
                    aria-hidden="true"
                  >
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  <span>
                    {calendar
                      ? `${calendar.sessionYear || '2026/2027'} · ${currentTermName}`
                      : 'Session Unconfigured'}
                  </span>
                </span>

                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '1px 7px',
                    borderRadius: '999px',
                    backgroundColor: calendar?.isCurrentTermConfigured
                      ? 'rgba(46, 125, 50, 0.1)'
                      : 'rgba(230, 81, 0, 0.1)',
                    color: calendar?.isCurrentTermConfigured ? '#2e7d32' : '#e65100',
                  }}
                >
                  {!calendar
                    ? 'Unconfigured'
                    : calendar.isCurrentTermConfigured
                      ? 'Active'
                      : 'Dates Incomplete'}
                </span>

                <span style={{ color: 'var(--color-roles-outline-variant)' }}>|</span>

                <Link
                  href="/settings"
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-roles-primary)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  Settings &rarr;
                </Link>
              </div>
            )}
          </div>

          {/* ADMIN OPERATIONAL OVERVIEW (5 Cards) */}
          {isAdmin && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '12px',
              }}
            >
              {/* 1. Enrolled Students */}
              <div
                style={{
                  padding: '16px',
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '10px',
                  boxShadow: 'var(--effect-soft-shadow)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      Enrolled Students
                    </span>
                    <span
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(2, 132, 199, 0.1)',
                        color: '#0284c7',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                      </svg>
                    </span>
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: '20px',
                        fontWeight: 700,
                        color: 'var(--color-roles-on-surface)',
                        lineHeight: 1.2,
                      }}
                    >
                      {activeStudentsCount} Active
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: 'var(--color-roles-on-surface-variant)',
                        marginTop: '3px',
                      }}
                    >
                      {intendingStudentsCount} prospective intake
                    </div>
                  </div>
                </div>

                <Link
                  href="/students"
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-roles-primary)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  View Students &rarr;
                </Link>
              </div>

              {/* 2. Today's Gate Arrivals */}
              <div
                style={{
                  padding: '16px',
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '10px',
                  boxShadow: 'var(--effect-soft-shadow)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      Today&apos;s Gate Arrivals
                    </span>
                    <span
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(13, 148, 136, 0.1)',
                        color: '#0f766e',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M9 12l2 2 4-4" />
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      </svg>
                    </span>
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: '20px',
                        fontWeight: 700,
                        color: 'var(--color-roles-on-surface)',
                        lineHeight: 1.2,
                      }}
                    >
                      {adminOverview.todayArrivedCount} / {adminOverview.enrolledCount}
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: !isSchoolDayToday
                          ? '#b45309'
                          : 'var(--color-roles-on-surface-variant)',
                        fontWeight: !isSchoolDayToday ? 600 : 400,
                        marginTop: '3px',
                      }}
                    >
                      {!isSchoolDayToday
                        ? 'No school today (weekend)'
                        : adminOverview.todayArrivedCount === 0
                          ? 'No gate arrivals confirmed yet'
                          : 'Arrived / Enrolled today'}
                    </div>
                  </div>
                </div>

                <Link
                  href="/attendance"
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-roles-primary)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  View Attendance &rarr;
                </Link>
              </div>

              {/* 3. Guardian Queue */}
              <div
                style={{
                  padding: '16px',
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '10px',
                  boxShadow: 'var(--effect-soft-shadow)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      Guardian Queue
                    </span>
                    <span
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '8px',
                        backgroundColor:
                          pendingLinksCount > 0
                            ? 'rgba(230, 81, 0, 0.1)'
                            : 'rgba(46, 125, 50, 0.1)',
                        color: pendingLinksCount > 0 ? '#e65100' : '#2e7d32',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                      </svg>
                    </span>
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: '20px',
                        fontWeight: 700,
                        color: 'var(--color-roles-on-surface)',
                        lineHeight: 1.2,
                      }}
                    >
                      {pendingLinksCount} Pending
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: pendingLinksCount > 0 ? '#e65100' : '#2e7d32',
                        fontWeight: 600,
                        marginTop: '3px',
                      }}
                    >
                      {pendingLinksCount > 0 ? 'Awaiting verification' : 'Queue clear'}
                    </div>
                  </div>
                </div>

                <Link
                  href="/guardian-links"
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-roles-primary)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  Review Links &rarr;
                </Link>
              </div>

              {/* 4. Fee Collections */}
              <div
                style={{
                  padding: '16px',
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '10px',
                  boxShadow: 'var(--effect-soft-shadow)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      Fee Collections
                    </span>
                    <span
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(46, 125, 50, 0.1)',
                        color: '#2e7d32',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="2" y="5" width="20" height="14" rx="2" />
                        <line x1="2" y1="10" x2="22" y2="10" />
                      </svg>
                    </span>
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: adminOverview.feeStatsReady ? '19px' : '15px',
                        fontWeight: 700,
                        color: adminOverview.feeStatsReady
                          ? '#2e7d32'
                          : 'var(--color-roles-on-surface-variant)',
                        lineHeight: 1.2,
                      }}
                    >
                      {adminOverview.feeStatsReady
                        ? formatNgnAmount(adminOverview.feeCollectionsTotal)
                        : 'Term Unconfigured'}
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: 'var(--color-roles-on-surface-variant)',
                        marginTop: '3px',
                      }}
                    >
                      {adminOverview.feeStatsReady
                        ? `Confirmed · ${currentTermName}`
                        : 'Set term dates in Settings'}
                    </div>
                  </div>
                </div>

                <Link
                  href="/payments"
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-roles-primary)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  View Payments &rarr;
                </Link>
              </div>

              {/* 5. Outstanding Fees */}
              <div
                style={{
                  padding: '16px',
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '10px',
                  boxShadow: 'var(--effect-soft-shadow)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      Outstanding Fees
                    </span>
                    <span
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '8px',
                        backgroundColor:
                          adminOverview.feeStatsReady && adminOverview.outstandingFeesTotal > 0
                            ? 'rgba(185, 28, 28, 0.1)'
                            : 'rgba(100, 116, 139, 0.1)',
                        color:
                          adminOverview.feeStatsReady && adminOverview.outstandingFeesTotal > 0
                            ? '#b91c1c'
                            : '#475569',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                      </svg>
                    </span>
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: adminOverview.feeStatsReady ? '19px' : '15px',
                        fontWeight: 700,
                        color:
                          adminOverview.feeStatsReady && adminOverview.outstandingFeesTotal > 0
                            ? '#b91c1c'
                            : adminOverview.feeStatsReady
                              ? '#2e7d32'
                              : 'var(--color-roles-on-surface-variant)',
                        lineHeight: 1.2,
                      }}
                    >
                      {adminOverview.feeStatsReady
                        ? formatNgnAmount(adminOverview.outstandingFeesTotal)
                        : 'Term Unconfigured'}
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: 'var(--color-roles-on-surface-variant)',
                        marginTop: '3px',
                      }}
                    >
                      {!adminOverview.feeStatsReady
                        ? 'Set term dates in Settings'
                        : adminOverview.outstandingFeesTotal === 0
                          ? `All ${currentTermName} fees settled`
                          : `${adminOverview.studentsWithOutstandingCount} student${adminOverview.studentsWithOutstandingCount === 1 ? '' : 's'} owing`}
                    </div>
                  </div>
                </div>

                <Link
                  href="/payments"
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-roles-primary)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  Manage Fees &rarr;
                </Link>
              </div>
            </div>
          )}

          {/* FRONT DESK OPERATIONAL OVERVIEW (4 Cards) */}
          {isFrontDesk && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '12px',
              }}
            >
              {/* 1. Prospective Students */}
              <div
                style={{
                  padding: '16px',
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '10px',
                  boxShadow: 'var(--effect-soft-shadow)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      Prospective Students
                    </span>
                    <span
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(2, 132, 199, 0.1)',
                        color: '#0284c7',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="8.5" cy="7" r="4" />
                        <line x1="20" y1="8" x2="20" y2="14" />
                        <line x1="23" y1="11" x2="17" y2="11" />
                      </svg>
                    </span>
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: '20px',
                        fontWeight: 700,
                        color: 'var(--color-roles-on-surface)',
                        lineHeight: 1.2,
                      }}
                    >
                      {frontDeskOverview.prospectiveStudentsCount} Awaiting
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: 'var(--color-roles-on-surface-variant)',
                        marginTop: '3px',
                      }}
                    >
                      {frontDeskOverview.todaysStudentIntakeCount > 0
                        ? `${frontDeskOverview.todaysStudentIntakeCount} registered today · awaiting admission`
                        : '0 registered today · awaiting admission'}
                    </div>
                  </div>
                </div>

                <Link
                  href="/students"
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-roles-primary)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  View Intake &rarr;
                </Link>
              </div>

              {/* 2. Guardian Queue */}
              <div
                style={{
                  padding: '16px',
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '10px',
                  boxShadow: 'var(--effect-soft-shadow)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      Guardian Queue
                    </span>
                    <span
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '8px',
                        backgroundColor:
                          frontDeskOverview.pendingGuardianLinksCount > 0
                            ? 'rgba(230, 81, 0, 0.1)'
                            : 'rgba(46, 125, 50, 0.1)',
                        color:
                          frontDeskOverview.pendingGuardianLinksCount > 0 ? '#e65100' : '#2e7d32',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                      </svg>
                    </span>
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: '20px',
                        fontWeight: 700,
                        color: 'var(--color-roles-on-surface)',
                        lineHeight: 1.2,
                      }}
                    >
                      {frontDeskOverview.pendingGuardianLinksCount} Pending
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color:
                          frontDeskOverview.pendingGuardianLinksCount > 0 ? '#e65100' : '#2e7d32',
                        fontWeight: 600,
                        marginTop: '3px',
                      }}
                    >
                      {frontDeskOverview.pendingGuardianLinksCount > 0
                        ? 'Awaiting verification'
                        : 'Queue clear'}
                    </div>
                  </div>
                </div>

                <Link
                  href="/guardian-links"
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-roles-primary)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  Review Guardian Links &rarr;
                </Link>
              </div>

              {/* 3. Today's Gate Arrivals */}
              <div
                style={{
                  padding: '16px',
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '10px',
                  boxShadow: 'var(--effect-soft-shadow)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      Today&apos;s Gate Arrivals
                    </span>
                    <span
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(13, 148, 136, 0.1)',
                        color: '#0f766e',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M9 12l2 2 4-4" />
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      </svg>
                    </span>
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: '20px',
                        fontWeight: 700,
                        color: 'var(--color-roles-on-surface)',
                        lineHeight: 1.2,
                      }}
                    >
                      {frontDeskOverview.todaysGateArrivalsCount} Confirmed
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: !isSchoolDayToday
                          ? '#b45309'
                          : 'var(--color-roles-on-surface-variant)',
                        fontWeight: !isSchoolDayToday ? 600 : 400,
                        marginTop: '3px',
                      }}
                    >
                      {!isSchoolDayToday
                        ? 'No school today (weekend)'
                        : frontDeskOverview.todaysGateArrivalsCount === 0
                          ? 'No gate arrivals confirmed yet'
                          : 'Parent arrival confirmations today'}
                    </div>
                  </div>
                </div>

                <Link
                  href="/arrival-code"
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-roles-primary)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  View Arrivals &rarr;
                </Link>
              </div>

              {/* 4. Today's Attendance */}
              <div
                style={{
                  padding: '16px',
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '10px',
                  boxShadow: 'var(--effect-soft-shadow)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      Today&apos;s Attendance
                    </span>
                    <span
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(79, 70, 229, 0.1)',
                        color: '#4f46e5',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M9 11l3 3L22 4" />
                        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                      </svg>
                    </span>
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: '20px',
                        fontWeight: 700,
                        color: 'var(--color-roles-on-surface)',
                        lineHeight: 1.2,
                      }}
                    >
                      {frontDeskExtras.presentCount} / {frontDeskExtras.totalStudents}
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: !isSchoolDayToday
                          ? '#b45309'
                          : 'var(--color-roles-on-surface-variant)',
                        fontWeight: !isSchoolDayToday ? 600 : 400,
                        marginTop: '3px',
                      }}
                    >
                      {!isSchoolDayToday
                        ? 'No school today (weekend)'
                        : frontDeskExtras.totalStudents === 0
                          ? 'No active students'
                          : frontDeskExtras.unresolvedCount > 0
                            ? `${frontDeskExtras.unresolvedCount} unresolved · ${frontDeskExtras.absentCount} absent`
                            : `All students resolved · ${frontDeskExtras.absentCount} absent`}
                    </div>
                  </div>
                </div>

                <Link
                  href="/attendance"
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-roles-primary)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  Open Attendance &rarr;
                </Link>
              </div>
            </div>
          )}

          {/* TEACHING STAFF OPERATIONAL OVERVIEW (3 Cards) */}
          {isGeneralStaff && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '12px',
              }}
            >
              {/* 1. Today's Attendance */}
              <div
                style={{
                  padding: '16px',
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '10px',
                  boxShadow: 'var(--effect-soft-shadow)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      Today&apos;s Attendance
                    </span>
                    <span
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(79, 70, 229, 0.1)',
                        color: '#4f46e5',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M9 11l3 3L22 4" />
                        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                      </svg>
                    </span>
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: '20px',
                        fontWeight: 700,
                        color: 'var(--color-roles-on-surface)',
                        lineHeight: 1.2,
                      }}
                    >
                      {teachingOverview.presentCount} / {teachingOverview.totalStudents}
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: !isSchoolDayToday
                          ? '#b45309'
                          : 'var(--color-roles-on-surface-variant)',
                        fontWeight: !isSchoolDayToday ? 600 : 400,
                        marginTop: '3px',
                      }}
                    >
                      {!isSchoolDayToday
                        ? 'No school today (weekend)'
                        : teachingOverview.totalStudents === 0
                          ? 'No active students'
                          : teachingOverview.unresolvedCount > 0
                            ? `${teachingOverview.unresolvedCount} unresolved · ${teachingOverview.absentCount} absent`
                            : `All students resolved · ${teachingOverview.absentCount} absent`}
                    </div>
                  </div>
                </div>

                <Link
                  href="/attendance"
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-roles-primary)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  Record Attendance &rarr;
                </Link>
              </div>

              {/* 2. Today's Gate Arrivals */}
              <div
                style={{
                  padding: '16px',
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '10px',
                  boxShadow: 'var(--effect-soft-shadow)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      Today&apos;s Gate Arrivals
                    </span>
                    <span
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(13, 148, 136, 0.1)',
                        color: '#0f766e',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M9 12l2 2 4-4" />
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      </svg>
                    </span>
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: '20px',
                        fontWeight: 700,
                        color: 'var(--color-roles-on-surface)',
                        lineHeight: 1.2,
                      }}
                    >
                      {teachingOverview.todayArrivedCount} Confirmed
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: !isSchoolDayToday
                          ? '#b45309'
                          : 'var(--color-roles-on-surface-variant)',
                        fontWeight: !isSchoolDayToday ? 600 : 400,
                        marginTop: '3px',
                      }}
                    >
                      {!isSchoolDayToday
                        ? 'No school today (weekend)'
                        : teachingOverview.todayArrivedCount === 0
                          ? 'No gate arrivals confirmed yet'
                          : 'Parent arrival confirmations today'}
                    </div>
                  </div>
                </div>

                <Link
                  href="/arrival-code"
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-roles-primary)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  Open Gate Display &rarr;
                </Link>
              </div>

              {/* 3. Guardian Queue */}
              <div
                style={{
                  padding: '16px',
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '10px',
                  boxShadow: 'var(--effect-soft-shadow)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      Guardian Queue
                    </span>
                    <span
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '8px',
                        backgroundColor:
                          pendingLinksCount > 0
                            ? 'rgba(230, 81, 0, 0.1)'
                            : 'rgba(46, 125, 50, 0.1)',
                        color: pendingLinksCount > 0 ? '#e65100' : '#2e7d32',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                      </svg>
                    </span>
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: '20px',
                        fontWeight: 700,
                        color: 'var(--color-roles-on-surface)',
                        lineHeight: 1.2,
                      }}
                    >
                      {pendingLinksCount} Pending
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: pendingLinksCount > 0 ? '#e65100' : '#2e7d32',
                        fontWeight: 600,
                        marginTop: '3px',
                      }}
                    >
                      {pendingLinksCount > 0 ? 'Awaiting verification' : 'Queue clear'}
                    </div>
                  </div>
                </div>

                <Link
                  href="/guardian-links"
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-roles-primary)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  Review Guardian Links &rarr;
                </Link>
              </div>

              {/* 4. Reported AI Answers */}
              <div
                style={{
                  padding: '16px',
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '10px',
                  boxShadow: 'var(--effect-soft-shadow)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      Answer Reports
                    </span>
                    <span
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '8px',
                        backgroundColor:
                          teachingOverview.openReportsCount > 0
                            ? 'rgba(217, 119, 6, 0.12)'
                            : 'rgba(5, 150, 105, 0.1)',
                        color:
                          teachingOverview.openReportsCount > 0 ? '#b45309' : '#047857',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                        <line x1="4" y1="22" x2="4" y2="15" />
                      </svg>
                    </span>
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: '20px',
                        fontWeight: 700,
                        color: 'var(--color-roles-on-surface)',
                        lineHeight: 1.2,
                      }}
                    >
                      {teachingOverview.openReportsCount} Open
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color:
                          teachingOverview.openReportsCount > 0 ? '#b45309' : '#047857',
                        fontWeight: 600,
                        marginTop: '3px',
                      }}
                    >
                      {teachingOverview.openReportsCount > 0
                        ? 'Awaiting staff review'
                        : 'All reports reviewed'}
                    </div>
                  </div>
                </div>

                <Link
                  href="/info?tab=reports"
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-roles-primary)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  Review Reports &rarr;
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* ========================================================
            4. ARRIVAL CODE GENERATION
            ======================================================== */}
        <section
          aria-labelledby="capabilities-heading"
          style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
        >
          <h2
            id="capabilities-heading"
            style={{
              fontFamily: 'var(--typography-title-medium-fontfamily)',
              fontSize: 'var(--typography-title-medium-fontsize)',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface)',
              margin: 0,
            }}
          >
            {'Arrival Code Generation'}
          </h2>

          <DashboardArrivalCodePanel />
        </section>

        {/* ========================================================
            5. STUDENT INTAKE & NUMBER GENERATION TABLE (ADMIN)
            ======================================================== */}
        {isAdmin && (
          <StudentNumberTable initialStudents={intendingStudentsWithStatus} />
        )}

        {/* ========================================================
            6. RECENT ACTIVITY (ADMIN & FRONT DESK SCOPED)
            ======================================================== */}
        {isAdmin && (
          <RecentActivitySection items={recentActivity} />
        )}
        {isFrontDesk && (
          <RecentActivitySection
            items={recentActivity}
            title="Recent Activity"
            subtitle="Latest student registrations, guardian-link activity, and confirmed gate arrivals."
          />
        )}
        {isGeneralStaff && (
          <RecentActivitySection
            items={recentActivity}
            title="Recent Activity"
            subtitle="Latest attendance records, gate arrivals, and guardian-link activity."
          />
        )}
      </div>
    </div>
  );
}
