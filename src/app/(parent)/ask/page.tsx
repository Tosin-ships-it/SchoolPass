import type { Metadata } from 'next';
import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getFrontDeskContacts } from '@/lib/attendance/calendar';
import { ParentDashboard } from './ParentDashboard';

export const metadata: Metadata = {
  title: 'Parent Dashboard | SchoolPass',
  description: 'View linked student records, current term attendance, fee balances, and access school services.',
};

export default async function AskPage() {
  const session = await getSession();

  if (!session || session.role !== 'parent') {
    redirect('/auth?view=login&returnUrl=/ask');
  }

  const frontDeskContacts = await getFrontDeskContacts().catch(() => null);

  return (
    <ParentDashboard
      parentName={session.user.name}
      parentEmail={session.user.email}
      isEmailVerified={session.isEmailVerified}
      frontDeskWhatsapp={frontDeskContacts?.frontDeskWhatsapp ?? null}
      frontDeskEmail={frontDeskContacts?.frontDeskEmail ?? null}
    />
  );
}
