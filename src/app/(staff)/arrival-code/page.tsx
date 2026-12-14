import type { Metadata } from 'next';
import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getOrCreateDailyArrivalCode } from '@/lib/arrival/checkinService';
import { ArrivalCodeManager } from './ArrivalCodeManager';

export const metadata: Metadata = {
  title: 'Gate Arrival Code | SchoolPass Staff',
  description: 'Daily school gate QR code and 6-digit manual fallback code for student arrival confirmation.',
};

export default async function ArrivalCodePage({
  searchParams,
}: {
  searchParams?: Promise<{ from?: string }>;
}) {
  const session = await getSession();

  if (!session || (session.role !== 'staff' && session.role !== 'admin')) {
    redirect('/auth/staff-login?returnUrl=/arrival-code');
  }

  const resolvedSearchParams = searchParams ? await searchParams : {};
  const origin = resolvedSearchParams?.from === 'attendance' ? 'attendance' : 'dashboard';

  // Pre-fetch today's daily arrival code
  const initialCodeData = await getOrCreateDailyArrivalCode();

  return (
    <ArrivalCodeManager
      initialCodeData={initialCodeData}
      userName={session.user.name}
      userRole={session.role}
      origin={origin}
    />
  );
}
