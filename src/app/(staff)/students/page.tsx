import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  getSession,
  assertFrontDeskAccess,
  getIntendingStudents,
  getAllStaffUsers,
  getConfiguredClasses,
  getConfiguredSessions,
} from '@/lib/auth';
import { StaffNav } from '../dashboard/StaffNav';
import { StudentsManager } from './StudentsManager';
import { filterIntendedClasses } from './intakeValidation';

export const metadata: Metadata = {
  title: 'Generate Student Number | SchoolPass Staff',
};

export default async function StudentsPage() {
  const session = await getSession();

  if (!session || (session.role !== 'staff' && session.role !== 'admin')) {
    redirect('/auth?view=login&returnUrl=/students');
  }

  const authCheck = await assertFrontDeskAccess();

  // If authenticated as staff but lacks front-desk permissions
  if (!authCheck.authorized) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          backgroundColor: 'var(--color-roles-background)',
          color: 'var(--color-roles-on-background)',
          padding: '32px 20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            maxWidth: '520px',
            width: '100%',
            backgroundColor: 'var(--color-roles-surface-container)',
            borderRadius: '12px',
            padding: '32px',
            border: '1px solid var(--color-roles-outline-variant)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div
            style={{
              fontSize: '32px',
              margin: '0 auto',
            }}
          >
            🔒
          </div>
          <h1
            style={{
              fontFamily: 'var(--typography-headline-small-fontfamily)',
              fontSize: 'var(--typography-headline-small-fontsize)',
              fontWeight: 700,
              color: 'var(--color-roles-error)',
              margin: 0,
            }}
          >
            Access Restricted
          </h1>
          <p
            style={{
              fontFamily: 'var(--typography-body-medium-fontfamily)',
              fontSize: 'var(--typography-body-medium-fontsize)',
              color: 'var(--color-roles-on-surface-variant)',
              lineHeight: 1.5,
              margin: 0,
            }}
          >
            Your staff account does not have front-desk registration permissions. Teaching staff are restricted to classroom attendance workflows by default. Please contact an Administrator to request front-desk access.
          </p>
          <div style={{ marginTop: '12px' }}>
            <Link
              href="/dashboard"
              style={{
                display: 'inline-block',
                padding: '10px 20px',
                backgroundColor: 'var(--color-roles-primary)',
                color: 'var(--color-roles-on-primary)',
                borderRadius: '8px',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              &larr; Return to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [initialStudents, staffList, rawAvailableClasses, availableSessions] = await Promise.all([
    getIntendingStudents(),
    session.role === 'admin' ? getAllStaffUsers() : Promise.resolve([]),
    getConfiguredClasses(),
    getConfiguredSessions(),
  ]);
  const availableClasses = filterIntendedClasses(rawAvailableClasses);

  return (
    <div
      className="sp-stu-page"
      style={{
        minHeight: '100dvh',
        backgroundColor: 'var(--color-roles-background)',
        color: 'var(--color-roles-on-background)',
        padding: '24px 20px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      <style>{`
        .sp-stu-m-only {
          display: none;
        }
        @media (max-width: 640px) {
          .sp-stu-page {
            padding: 16px 14px !important;
          }
          .sp-stu-page-inner {
            gap: 16px !important;
          }
          .sp-stu-d-only {
            display: none !important;
          }
          .sp-stu-m-only {
            display: inline !important;
          }
          .sp-stu-title {
            font-size: 21px !important;
            margin-bottom: 4px !important;
          }
          .sp-stu-subtitle {
            font-size: 13px !important;
            line-height: 1.4 !important;
          }
        }
      `}</style>
      <div
        className="sp-stu-page-inner"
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
          roleBadgeText={session.role === 'admin' ? 'Administrator' : 'Front Desk'}
          isAdmin={session.role === 'admin'}
          isFrontDesk={session.role !== 'admin'}
        />

        {/* Page Title & Scope */}
        <div>
          <h1
            className="sp-stu-title"
            style={{
              fontFamily: 'var(--typography-headline-small-fontfamily)',
              fontSize: 'var(--typography-headline-small-fontsize)',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface)',
              margin: '0 0 6px 0',
            }}
          >
            Student Number Generation
          </h1>
          <p
            className="sp-stu-subtitle"
            style={{
              fontFamily: 'var(--typography-body-medium-fontfamily)',
              fontSize: 'var(--typography-body-medium-fontsize)',
              color: 'var(--color-roles-on-surface-variant)',
              margin: 0,
            }}
          >
            <span className="sp-stu-d-only">
              Generate official student numbers (SP-YYYY-NNNN) for prospective students and issue intake slips prior to formal admission.
            </span>
            <span className="sp-stu-m-only">
              Generate student numbers (SP-YYYY-NNNN) for prospective students.
            </span>
          </p>
        </div>

        {/* Interactive Intake & Directory Manager */}
        <StudentsManager
          initialStudents={initialStudents}
          staffRole={session.role}
          staffList={staffList}
          availableClasses={availableClasses}
          availableSessions={availableSessions}
        />
      </div>
    </div>
  );
}
