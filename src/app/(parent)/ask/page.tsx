import type { Metadata } from 'next';
import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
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

  const frontDeskWhatsapp =
    process.env.FRONT_DESK_WHATSAPP ||
    process.env.NEXT_PUBLIC_FRONT_DESK_WHATSAPP ||
    null;

  return (
    <ParentDashboard
      parentName={session.user.name}
      parentEmail={session.user.email}
      isEmailVerified={session.isEmailVerified}
      frontDeskWhatsapp={frontDeskWhatsapp}
    />
  );
}
