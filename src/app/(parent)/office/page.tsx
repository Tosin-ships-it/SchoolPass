import type { Metadata } from 'next';
import React from 'react';
import { redirect } from 'next/navigation';
import { getSession, getParentStudentLinks } from '@/lib/auth';
import { getFrontDeskContacts } from '@/lib/attendance/calendar';
import { ParentNav } from '../components/ParentNav';
import { AskOfficeClient } from './AskOfficeClient';

export const metadata: Metadata = {
  title: 'Ask the Office | SchoolPass',
  description:
    'Send unanswered school enquiries directly to the Front Desk Officer via WhatsApp.',
};

interface OfficePageProps {
  searchParams?: Promise<{ q?: string }>;
}

export default async function AskOfficePage({ searchParams }: OfficePageProps) {
  const session = await getSession();

  if (!session || session.role !== 'parent') {
    redirect('/auth?view=login&returnUrl=/office');
  }

  const [links, resolvedSearchParams, frontDeskContacts] = await Promise.all([
    getParentStudentLinks(session.userId),
    searchParams ? searchParams : Promise.resolve({} as { q?: string }),
    getFrontDeskContacts().catch(() => null),
  ]);

  const configuredNumber = frontDeskContacts?.frontDeskWhatsapp ?? null;
  const configuredEmail = frontDeskContacts?.frontDeskEmail ?? null;

  const initialQuestion =
    typeof resolvedSearchParams?.q === 'string' ? resolvedSearchParams.q.slice(0, 1000) : '';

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
        <ParentNav
          parentName={session.user.name}
          parentEmail={session.user.email}
          isEmailVerified={session.isEmailVerified}
          linkedChildrenCount={links.length}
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
            Ask the Office
          </h1>
          <p
            style={{
              fontSize: '14px',
              color: 'var(--color-roles-on-surface-variant)',
              margin: 0,
            }}
          >
            Reach the school&apos;s designated Front Desk Officer through WhatsApp when you need
            help from school staff.
          </p>
        </div>

        <AskOfficeClient
          whatsappNumber={configuredNumber || null}
          frontDeskEmail={configuredEmail}
          initialQuestion={initialQuestion}
        />
      </div>
    </div>
  );
}
