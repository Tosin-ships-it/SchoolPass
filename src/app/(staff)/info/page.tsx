import type { Metadata } from 'next';
import React from 'react';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { assertFrontDeskAccess, getSession } from '@/lib/auth';
import { StaffNav } from '../dashboard/StaffNav';
import type { ApprovedInfoRow } from './ApprovedInfoManager';
import type { AnswerReportRow } from '../reports/AnswerReportsManager';
import { SchoolInfoWorkspace, type SchoolInfoTab } from './SchoolInfoWorkspace';

export const metadata: Metadata = {
  title: 'School Information & Reports | SchoolPass',
};

export default async function ApprovedInfoPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const session = await getSession();
  if (!session || (session.role !== 'staff' && session.role !== 'admin')) {
    redirect('/auth?view=login&returnUrl=/info');
  }

  const resolvedParams = searchParams ? await searchParams : undefined;
  const initialTab: SchoolInfoTab =
    resolvedParams?.tab === 'reports' ? 'reports' : 'info';

  const isAdmin = session.role === 'admin';
  const frontDeskAccess = await assertFrontDeskAccess();
  const isFrontDesk = !isAdmin && frontDeskAccess.authorized;
  const roleBadgeText = isAdmin ? 'Admin' : isFrontDesk ? 'Front Desk' : 'Staff';

  const [records, reportRows] = await Promise.all([
    prisma.approvedSchoolInfo
      .findMany({
        orderBy: [{ isActive: 'desc' }, { updatedAt: 'desc' }],
        include: {
          _count: { select: { passages: true } },
        },
      })
      .catch(() => []),
    prisma.answerReport
      .findMany({
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        take: 100,
      })
      .catch(() => []),
  ]);

  const initialItems: ApprovedInfoRow[] = records.map((r) => ({
    id: r.id,
    category: r.category,
    title: r.title,
    content: r.content,
    isActive: r.isActive,
    version: r.version,
    updatedAt: r.updatedAt.toISOString(),
    passageCount: r._count.passages,
  }));

  const initialReports: AnswerReportRow[] = reportRows.map((r) => ({
    id: r.id,
    question: r.question,
    answer: r.answer,
    reason: r.reason,
    note: r.note,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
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
          roleBadgeText={roleBadgeText}
          isAdmin={isAdmin}
          isFrontDesk={isFrontDesk}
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
            School Information &amp; Reports
          </h1>
          <p
            style={{
              fontSize: '14px',
              color: 'var(--color-roles-on-surface-variant)',
              margin: 0,
            }}
          >
            Manage approved school policies and review AI answers flagged by parents.
          </p>
        </div>

        <SchoolInfoWorkspace
          initialItems={initialItems}
          initialReports={initialReports}
          initialTab={initialTab}
        />
      </div>
    </div>
  );
}
