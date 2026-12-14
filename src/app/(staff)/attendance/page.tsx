import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession, assertFrontDeskAccess } from '@/lib/auth';
import { getAcademicCalendar } from '@/lib/attendance/calendar';
import { getLagosTodayIso, loadAttendanceSheet } from '@/lib/attendance/records';
import { StaffNav } from '../dashboard/StaffNav';
import { AttendanceManager } from './AttendanceManager';

export const metadata: Metadata = {
  title: 'Attendance Recording | SchoolPass Staff',
  description: 'Record and review daily staff attendance for active students.',
};

export default async function StaffAttendancePage() {
  const session = await getSession();

  if (!session || (session.role !== 'staff' && session.role !== 'admin')) {
    redirect('/auth/staff-login?returnUrl=/attendance');
  }

  const frontDeskAccess = await assertFrontDeskAccess();
  const isAdmin = session.role === 'admin';
  const isFrontDesk = !isAdmin && frontDeskAccess.authorized;

  const roleBadgeText = isAdmin
    ? 'Administrator'
    : isFrontDesk
    ? 'Front Desk'
    : 'Teaching Staff';

  const todayIso = getLagosTodayIso();
  const [calendar, initialSheet] = await Promise.all([
    getAcademicCalendar().catch(() => null),
    loadAttendanceSheet({ dateIso: todayIso }),
  ]);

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
        {/* Navigation Header */}
        <StaffNav
          staffName={session.user.name}
          staffEmail={session.user.email}
          roleBadgeText={roleBadgeText}
          isAdmin={isAdmin}
          isFrontDesk={isFrontDesk}
        />

        {/* Page Title, Term Context & Gate Arrival Code Access */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <h1
              style={{
                fontFamily: 'var(--typography-headline-small-fontfamily)',
                fontSize: 'var(--typography-headline-small-fontsize)',
                fontWeight: 700,
                color: 'var(--color-roles-on-surface)',
                margin: '0 0 6px 0',
              }}
            >
              Attendance Recording
            </h1>
            <p
              style={{
                fontFamily: 'var(--typography-body-medium-fontfamily)',
                fontSize: 'var(--typography-body-medium-fontsize)',
                color: 'var(--color-roles-on-surface-variant)',
                margin: 0,
              }}
            >
              Record daily classroom attendance (Present or Absent) and review parent gate arrival confirmations.
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <div
              style={{
                padding: '7px 12px',
                borderRadius: '6px',
                backgroundColor: 'var(--color-roles-surface)',
                border: '1px solid var(--color-roles-outline-variant)',
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--color-roles-on-surface)',
              }}
            >
              {calendar?.sessionYear || '2026/2027'} &bull; {currentTermName}
            </div>

            <Link
              href="/arrival-code?from=attendance"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '6px',
                backgroundColor: 'var(--color-roles-primary)',
                color: 'var(--color-roles-on-primary)',
                fontSize: '13px',
                fontWeight: 600,
                textDecoration: 'none',
                boxShadow: 'var(--effect-soft-shadow)',
              }}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="14" y="14" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
              </svg>
              <span>Gate Arrival Codes &amp; QR</span>
            </Link>
          </div>
        </div>

        {/* Dedicated Attendance Roll-Call Manager */}
        <AttendanceManager initialSheet={initialSheet} todayIso={todayIso} />
      </div>
    </div>
  );
}
