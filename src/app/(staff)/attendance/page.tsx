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
  title: 'Daily Attendance | SchoolPass Staff',
  description: 'Review gate arrivals and sign in students whose parents could not sign in.',
};

export default async function StaffAttendancePage() {
  const session = await getSession();

  if (!session || (session.role !== 'staff' && session.role !== 'admin')) {
    redirect('/auth?view=login&returnUrl=/attendance');
  }

  const frontDeskAccess = await assertFrontDeskAccess();
  const isAdmin = session.role === 'admin';
  const isFrontDesk = !isAdmin && frontDeskAccess.authorized;

  const roleBadgeText = isAdmin
    ? 'Administrator'
    : isFrontDesk
    ? 'Front Desk'
    : 'Staff';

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
      className="sp-att-page"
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
      <style>{`
        .sp-att-m-only {
          display: none;
        }
        @media (max-width: 640px) {
          .sp-att-page {
            padding: 16px 14px 36px !important;
          }
          .sp-att-page-inner {
            gap: 16px !important;
          }
          .sp-att-d-only {
            display: none !important;
          }
          .sp-att-m-only {
            display: inline !important;
          }
          .sp-att-title {
            font-size: 21px !important;
            margin-bottom: 4px !important;
          }
          .sp-att-subtitle {
            font-size: 13px !important;
            line-height: 1.4 !important;
          }
          .sp-att-header-actions {
            gap: 8px !important;
          }
          .sp-att-term-pill {
            padding: 6px 10px !important;
            font-size: 11.5px !important;
          }
          .sp-att-qr-link {
            padding: 7px 12px !important;
            font-size: 12px !important;
          }
        }
      `}</style>
      <div
        className="sp-att-page-inner"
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
              className="sp-att-title"
              style={{
                fontFamily: 'var(--typography-headline-small-fontfamily)',
                fontSize: 'var(--typography-headline-small-fontsize)',
                fontWeight: 700,
                color: 'var(--color-roles-on-surface)',
                margin: '0 0 6px 0',
              }}
            >
              Daily Attendance
            </h1>
            <p
              className="sp-att-subtitle"
              style={{
                fontFamily: 'var(--typography-body-medium-fontfamily)',
                fontSize: 'var(--typography-body-medium-fontsize)',
                color: 'var(--color-roles-on-surface-variant)',
                margin: 0,
              }}
            >
              <span className="sp-att-d-only">
                Gate arrivals are the source of truth. Sign in students whose parents could not sign in; students without a sign-in are marked Absent for the day.
              </span>
              <span className="sp-att-m-only">
                Sign in students missing parent gate check-in.
              </span>
            </p>
          </div>

          <div
            className="sp-att-header-actions"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <div
              className="sp-att-term-pill"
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
              className="sp-att-qr-link"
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
              <span className="sp-att-d-only">Gate Arrival Codes &amp; QR</span>
              <span className="sp-att-m-only">Gate Codes &amp; QR</span>
            </Link>
          </div>
        </div>

        {/* Gate Arrivals & Staff Sign-In Manager */}
        <AttendanceManager initialSheet={initialSheet} todayIso={todayIso} />
      </div>
    </div>
  );
}
