import type { Metadata } from 'next';
import React from 'react';
import { redirect } from 'next/navigation';
import { getSession, assertFrontDeskAccess, getStaffLinkRequests, listAllGuardianLinks } from '@/lib/auth';
import { StaffNav } from '../dashboard/StaffNav';
import { GuardianLinksManager } from './GuardianLinksManager';

export const metadata: Metadata = {
  title: 'Guardian Links | SchoolPass Staff',
};

export default async function GuardianLinksPage() {
  const session = await getSession();

  if (!session || (session.role !== 'staff' && session.role !== 'admin')) {
    redirect('/auth?view=login&returnUrl=/guardian-links');
  }

  const [frontDeskAccess, requests, activeLinks] = await Promise.all([
    assertFrontDeskAccess(),
    getStaffLinkRequests(),
    listAllGuardianLinks(),
  ]);

  const isAdmin = session.role === 'admin';
  const isFrontDesk = !isAdmin && frontDeskAccess.authorized;
  const roleBadgeText = isAdmin
    ? 'Administrator'
    : isFrontDesk
    ? 'Front Desk'
    : 'Staff';

  return (
    <div
      className="sp-gl-page"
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
      <style>{`
        .sp-gl-mobile-only {
          display: none;
        }
        @media (max-width: 640px) {
          .sp-gl-page {
            padding: 16px 14px !important;
          }
          .sp-gl-page-inner {
            gap: 16px !important;
          }
          .sp-gl-title {
            font-size: 21px !important;
            margin-bottom: 4px !important;
          }
          .sp-gl-subtitle {
            font-size: 13px !important;
            line-height: 1.4 !important;
          }
          .sp-gl-desktop-only {
            display: none !important;
          }
          .sp-gl-mobile-only {
            display: inline !important;
          }
        }
      `}</style>
      <div
        className="sp-gl-page-inner"
        style={{
          width: '100%',
          maxWidth: '1040px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        {/* Navigation Header */}
        <StaffNav
          staffName={session.user.name}
          staffEmail={session.user.email}
          roleBadgeText={roleBadgeText}
          isAdmin={isAdmin}
          isFrontDesk={isFrontDesk}
        />

        {/* Page Title & Scope */}
        <div>
          <h1
            className="sp-gl-title"
            style={{
              fontFamily: 'var(--typography-headline-small-fontfamily)',
              fontSize: 'var(--typography-headline-small-fontsize)',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface)',
              margin: '0 0 6px 0',
            }}
          >
            <span className="sp-gl-desktop-only">Guardian Links Management</span>
            <span className="sp-gl-mobile-only">Guardian Links</span>
          </h1>
          <p
            className="sp-gl-subtitle"
            style={{
              fontFamily: 'var(--typography-body-medium-fontfamily)',
              fontSize: 'var(--typography-body-medium-fontsize)',
              color: 'var(--color-roles-on-surface-variant)',
              margin: 0,
            }}
          >
            <span className="sp-gl-desktop-only">
              Review pending parent student link requests and manage authorized parent-to-student records.
            </span>
            <span className="sp-gl-mobile-only">
              Review link requests and manage guardian access.
            </span>
          </p>
        </div>

        {/* Interactive Manager */}
        <GuardianLinksManager
          initialRequests={requests}
          initialActiveLinks={activeLinks}
          staffRole={session.role}
        />
      </div>
    </div>
  );
}

