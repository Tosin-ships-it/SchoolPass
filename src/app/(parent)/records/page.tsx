import type { Metadata } from 'next';
import React from 'react';
import { redirect } from 'next/navigation';
import { getSession, getParentRequests, getParentStudentLinks } from '@/lib/auth';
import { StudentLinkSection } from './StudentLinkSection';
import { StudentRecordsPanel } from './StudentRecordsPanel';
import { ParentNav } from '../components/ParentNav';

export const metadata: Metadata = {
  title: "My Child's Records | SchoolPass",
};

export default async function RecordsPage() {
  const session = await getSession();

  if (!session || session.role !== 'parent') {
    redirect('/auth?view=login&returnUrl=/records');
  }

  const [requests, activeLinks] = await Promise.all([
    getParentRequests(session.userId),
    getParentStudentLinks(session.userId),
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
        {/* Navigation Bar */}
        <ParentNav
          parentName={session.user.name}
          parentEmail={session.user.email}
          isEmailVerified={session.isEmailVerified}
          linkedChildrenCount={activeLinks.length}
        />

        {/* Welcome Section */}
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
            My Child&apos;s Records
          </h1>
          <p
            style={{
              fontFamily: 'var(--typography-body-medium-fontfamily)',
              fontSize: 'var(--typography-body-medium-fontsize)',
              color: 'var(--color-roles-on-surface-variant)',
              margin: 0,
            }}
          >
            Welcome, {session.user.name}. View your verified children&apos;s records or submit your child&apos;s Student
            Number for staff approval.
          </p>
        </div>

        {/* Attendance, Fee Balance & Payment History for Linked Children */}
        {activeLinks.length > 0 && <StudentRecordsPanel />}

        {/* Interactive Student Linking & Request Tracking */}
        <StudentLinkSection initialRequests={requests} initialActiveLinks={activeLinks} />


      </div>
    </div>
  );
}
