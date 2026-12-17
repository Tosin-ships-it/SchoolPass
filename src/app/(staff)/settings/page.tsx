import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { assertAdminSession, getSession } from '@/lib/auth';
import { getAcademicCalendar } from '@/lib/attendance/calendar';
import { StaffNav } from '../dashboard/StaffNav';
import { getOperationalSettings } from './actions';
import { SettingsManager } from './SettingsManager';

export const metadata: Metadata = {
  title: 'School Settings | SchoolPass Admin',
};

export default async function SettingsPage() {
  const session = await getSession();

  if (!session || (session.role !== 'staff' && session.role !== 'admin')) {
    redirect('/auth?view=login&returnUrl=/settings');
  }

  const adminCheck = await assertAdminSession();

  if (!adminCheck.authorized) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          backgroundColor: 'var(--color-roles-background)',
          color: 'var(--color-roles-on-background)',
          padding: '24px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '560px',
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-color)',
            boxShadow: 'var(--effect-soft-shadow)',
            borderRadius: '8px',
            padding: '28px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <h1
            style={{
              fontFamily: 'var(--typography-headline-small-fontfamily)',
              fontSize: 'var(--typography-headline-small-fontsize)',
              color: 'var(--color-roles-on-surface)',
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
              margin: 0,
              lineHeight: 1.6,
            }}
          >
            School settings, academic session configurations, and operational settings are restricted
            strictly to Administrator accounts. Teaching staff and front-desk personnel are not
            permitted to modify school configuration.
          </p>
          <div>
            <Link
              href="/dashboard"
              style={{
                color: 'var(--color-roles-primary)',
                fontWeight: 600,
                textDecoration: 'none',
                fontSize: '14px',
              }}
            >
              &larr; Return to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [calendar, operationalSettings] = await Promise.all([
    getAcademicCalendar(),
    getOperationalSettings(),
  ]);

  return (
    <div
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
      <div
        style={{
          width: '100%',
          maxWidth: '1040px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        {/* Navigation Bar */}
        <StaffNav
          staffName={session.user.name}
          staffEmail={session.user.email}
          roleBadgeText="Administrator"
          isAdmin={true}
          isFrontDesk={false}
        />

        {/* Page Title & Intro */}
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
            School Settings
          </h1>
          <p
            style={{
              fontFamily: 'var(--typography-body-medium-fontfamily)',
              fontSize: 'var(--typography-body-medium-fontsize)',
              color: 'var(--color-roles-on-surface-variant)',
              margin: 0,
            }}
          >
            Manage academic sessions, term calendars, active school periods, and operational settings.
          </p>
        </div>

        {/* Settings Manager Client Component */}
        <SettingsManager
          initialCalendar={calendar}
          initialOperationalSettings={operationalSettings}
        />
      </div>
    </div>
  );
}

