import type { Metadata } from 'next';
import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { ParentPayPortal } from './ParentPayPortal';
import { ParentNav } from '../components/ParentNav';

export const metadata: Metadata = {
  title: 'Fee Management & Payments | SchoolPass',
  description: 'View child fee obligations, term arrears breakdown, and pay school fees online securely.',
};

export default async function ParentPayPage() {
  const session = await getSession();

  if (!session || session.role !== 'parent') {
    redirect('/auth?view=login&returnUrl=/pay');
  }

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
        {/* Navigation Header */}
        <ParentNav
          parentName={session.user.name}
          parentEmail={session.user.email}
          isEmailVerified={session.isEmailVerified}
        />

        {/* Header Greeting */}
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
            School Fees &amp; Online Payments
          </h1>
          <p
            style={{
              fontSize: '14px',
              color: 'var(--color-roles-on-surface-variant)',
              margin: 0,
            }}
          >
            Welcome, {session.user.name}. View outstanding fee obligations, itemized levies, and pay securely online via Flutterwave.
          </p>
        </div>

        {/* Main Portal View */}
        <ParentPayPortal />


      </div>
    </div>
  );
}

