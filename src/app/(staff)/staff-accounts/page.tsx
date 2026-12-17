import type { Metadata } from 'next';
import Link from 'next/link';
import React from 'react';
import { redirect } from 'next/navigation';
import { assertAdminSession, getAllStaffUsers, getSession } from '@/lib/auth';
import { StaffNav } from '../dashboard/StaffNav';
import { StaffAccountsManager, type StaffAccountRow } from './StaffAccountsManager';

export const metadata: Metadata = {
  title: 'Staff Accounts | SchoolPass Admin',
};

export default async function StaffAccountsPage() {
  const session = await getSession();
  if (!session || (session.role !== 'staff' && session.role !== 'admin')) {
    redirect('/auth?view=login&returnUrl=/staff-accounts');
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
            borderRadius: '10px',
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
              fontSize: '14px',
              color: 'var(--color-roles-on-surface-variant)',
              margin: 0,
              lineHeight: 1.6,
            }}
          >
            Staff account management is restricted to Admin accounts.
          </p>
          <Link
            href="/dashboard"
            style={{
              color: 'var(--color-roles-primary)',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            &larr; Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const rawAccounts = await getAllStaffUsers().catch(() => []);
  const initialAccounts: StaffAccountRow[] = rawAccounts.map((acc) => ({
    id: acc.id,
    name: acc.name,
    email: acc.email,
    role: acc.role,
    isFrontDesk: acc.isFrontDesk,
    createdAt: acc.createdAt instanceof Date ? acc.createdAt.toISOString() : String(acc.createdAt),
  }));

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
        <StaffNav
          staffName={session.user.name}
          staffEmail={session.user.email}
          roleBadgeText="Admin"
          isAdmin={true}
          isFrontDesk={false}
        />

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
            Staff Accounts
          </h1>
          <p
            style={{
              fontSize: '14px',
              color: 'var(--color-roles-on-surface-variant)',
              margin: 0,
            }}
          >
            Create staff accounts, manage Front Desk and Admin permissions, and reset passwords.
          </p>
        </div>

        <StaffAccountsManager
          initialAccounts={initialAccounts}
          currentAdminId={session.userId}
        />
      </div>
    </div>
  );
}
