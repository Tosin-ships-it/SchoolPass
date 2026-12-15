import type { Metadata } from 'next';
import React from 'react';
import { redirect } from 'next/navigation';
import { getSession, getParentStudentLinks } from '@/lib/auth';
import { ParentNav } from '../components/ParentNav';
import { ParentArrivalClient } from './ParentArrivalClient';

export const metadata: Metadata = {
  title: 'Confirm Gate Arrival | SchoolPass',
  description: 'Confirm daily school gate arrival for your child via QR code scan or 6-digit gate code.',
};

export default async function ArrivalPage() {
  const session = await getSession();

  if (!session || session.role !== 'parent') {
    redirect('/auth?view=login&returnUrl=/arrival');
  }

  const links = await getParentStudentLinks(session.userId);

  // getParentStudentLinks already excludes leavers (leftAt !== null)
  const activeStudents = links.map((l) => ({
    id: l.studentId,
    name: l.studentName,
    studentNumber: l.studentNumber || '',
    className: l.className || '',
  }));

  return (
    <div
      style={{
        minHeight: '100dvh',
        backgroundColor: 'var(--color-roles-background, #f8fafc)',
        color: 'var(--color-roles-on-background, #0f172a)',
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
          maxWidth: '680px',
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
          linkedChildrenCount={activeStudents.length}
        />

        {/* Client Interface */}
        <ParentArrivalClient
          students={activeStudents}
          parentEmail={session.user.email}
        />
      </div>
    </div>
  );
}
