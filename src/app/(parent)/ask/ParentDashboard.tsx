'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AskSchoolQuestions } from './AskSchoolQuestions';
import { StudentCheckinCard } from '../components/StudentCheckinCard';
import { ParentNav } from '../components/ParentNav';
import { AskOfficeModal } from '../components/AskOfficeModal';
import type {
  ParentDashboardData,
  RecentActivityItem,
} from '@/app/api/records/dashboard/route';

interface Props {
  parentName: string;
  parentEmail: string;
  isEmailVerified?: boolean;
  frontDeskWhatsapp?: string | null;
  frontDeskEmail?: string | null;
}

const RECENT_ACTIVITY_PAGE_SIZE = 6;

export function ParentDashboard({
  parentName,
  parentEmail,
  isEmailVerified,
  frontDeskWhatsapp = null,
  frontDeskEmail = null,
}: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ParentDashboardData | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [arrivalScope, setArrivalScope] = useState<'SINGLE' | 'ALL'>('SINGLE');
  const [activityPage, setActivityPage] = useState(1);
  const [officeModalOpen, setOfficeModalOpen] = useState(false);
  const [officeInitialQuestion, setOfficeInitialQuestion] = useState('');

  const openOfficeModal = (question?: string) => {
    setOfficeInitialQuestion(question ?? '');
    setOfficeModalOpen(true);
  };

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/records/dashboard');
      if (!res.ok) {
        throw new Error('Failed to load dashboard records.');
      }
      const json: ParentDashboardData = await res.json();
      if (!json.success) {
        throw new Error(json.error || 'Unable to retrieve dashboard information.');
      }
      setData(json);
      setActivityPage(1);
    } catch {
      setError('Unable to load dashboard information. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const isLinked = data?.linkState.type === 'LINKED';
  const isPending = data?.linkState.type === 'PENDING_VERIFICATION';
  const isUnlinked = data?.linkState.type === 'UNLINKED';

  const currentChild =
    (data?.children && data.children.find((c) => c.studentId === selectedStudentId)) ||
    data?.children?.[0];

  return (
    <div
      className="sp-pd-page"
      style={{
        minHeight: '100dvh',
        backgroundColor: 'var(--color-roles-background)',
        color: 'var(--color-roles-on-background)',
        padding: '24px 20px 48px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        boxSizing: 'border-box',
      }}
    >
      <style>{`
        .sp-pd-m-only {
          display: none;
        }
        @media (max-width: 640px) {
          .sp-pd-page {
            padding: 16px 14px 36px !important;
          }
          .sp-pd-inner {
            gap: 16px !important;
          }
          .sp-pd-d-only {
            display: none !important;
          }
          .sp-pd-m-only {
            display: inline !important;
          }
          .sp-pd-welcome-title {
            font-size: 21px !important;
          }
          .sp-pd-welcome-sub {
            font-size: 13px !important;
          }
          .sp-pd-card {
            padding: 16px 14px !important;
            gap: 12px !important;
          }
          .sp-pd-child-name {
            font-size: 18px !important;
          }
          .sp-pd-child-meta {
            font-size: 12.5px !important;
          }
          .sp-pd-section-sub {
            font-size: 12.5px !important;
            line-height: 1.4 !important;
          }
          .sp-pd-panels-grid {
            grid-template-columns: 1fr !important;
            gap: 12px !important;
          }
          .sp-pd-panel {
            padding: 12px 14px !important;
            gap: 10px !important;
          }
          .sp-pd-office-btn {
            padding: 6px 12px !important;
            font-size: 12px !important;
          }
        }
      `}</style>
      <div
        className="sp-pd-inner"
        style={{
          width: '100%',
          maxWidth: '1040px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        {/* ========================================================
            1. HORIZONTAL NAVIGATION HEADER
            ======================================================== */}
        <ParentNav
          parentName={parentName}
          parentEmail={parentEmail}
          isEmailVerified={isEmailVerified ?? data?.isEmailVerified ?? true}
          linkedChildrenCount={data?.children?.length}
        />

        {/* ========================================================
            2. WELCOME & ACCOUNT STATUS SECTION
            ======================================================== */}
        <section
          aria-labelledby="dashboard-welcome-heading"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
        >
          <h1
            id="dashboard-welcome-heading"
            className="sp-pd-welcome-title"
            style={{
              fontFamily: 'var(--typography-headline-small-fontfamily)',
              fontSize: 'var(--typography-headline-small-fontsize)',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface)',
              margin: 0,
            }}
          >
            Welcome, {parentName}
          </h1>
          <p
            className="sp-pd-welcome-sub"
            style={{
              fontFamily: 'var(--typography-body-medium-fontfamily)',
              fontSize: 'var(--typography-body-medium-fontsize)',
              color: 'var(--color-roles-on-surface-variant)',
              margin: '4px 0 0',
            }}
          >
            Here&apos;s an overview of your child&apos;s school information.
          </p>
        </section>

        {/* ========================================================
            3. ERROR & LOADING STATES
            ======================================================== */}
        {error && (
          <div
            role="alert"
            style={{
              padding: '16px',
              backgroundColor: 'rgba(186, 26, 26, 0.08)',
              border: '1px solid var(--color-roles-error)',
              borderRadius: '8px',
              color: 'var(--color-roles-error)',
              fontSize: '14px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>{error}</span>
            <button
              onClick={loadDashboard}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-roles-error)',
                fontWeight: 700,
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Retry
            </button>
          </div>
        )}

        {loading && (
          <div
            style={{
              padding: '40px 20px',
              textAlign: 'center',
              color: 'var(--color-roles-on-surface-variant)',
              backgroundColor: 'var(--color-roles-surface)',
              border: '1px solid var(--color-roles-outline-color)',
              borderRadius: '8px',
            }}
          >
            Loading your family records...
          </div>
        )}

        {/* ========================================================
            4. SECTION 1: STUDENT ARRIVAL CARD
            ======================================================== */}
        {!loading && isLinked && currentChild && (
          <section
            aria-label="Student arrival card"
            className="sp-pd-card"
            style={{
              backgroundColor: 'var(--color-roles-surface)',
              border: '1px solid var(--color-roles-outline-color)',
              boxShadow: 'var(--effect-soft-shadow)',
              borderRadius: '8px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            {data?.children && data.children.length > 1 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '2px',
                  flexWrap: 'wrap',
                }}
              >
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    color: 'var(--color-roles-on-surface-variant)',
                  }}
                >
                  Student:
                </span>
                <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                  <select
                    aria-label="Select ward"
                    value={currentChild.studentId}
                    onChange={(e) => {
                      setSelectedStudentId(e.target.value);
                      setArrivalScope('SINGLE');
                    }}
                    style={{
                      appearance: 'none',
                      WebkitAppearance: 'none',
                      padding: '4px 30px 4px 12px',
                      borderRadius: '999px',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      border:
                        arrivalScope === 'SINGLE'
                          ? '1px solid var(--color-roles-primary)'
                          : '1px solid var(--color-roles-outline-variant)',
                      backgroundColor:
                        arrivalScope === 'SINGLE'
                          ? 'rgba(8, 126, 139, 0.1)'
                          : 'var(--color-roles-surface)',
                      color:
                        arrivalScope === 'SINGLE'
                          ? 'var(--color-roles-primary)'
                          : 'var(--color-roles-on-surface-variant)',
                    }}
                  >
                    {data.children.map((c) => (
                      <option
                        key={c.studentId}
                        value={c.studentId}
                        style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
                      >
                        {c.studentName}
                      </option>
                    ))}
                  </select>
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={
                      arrivalScope === 'SINGLE'
                        ? 'var(--color-roles-primary)'
                        : 'var(--color-roles-on-surface-variant)'
                    }
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    style={{ position: 'absolute', right: '10px', pointerEvents: 'none' }}
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </div>
                <button
                  type="button"
                  onClick={() => setArrivalScope('ALL')}
                  style={{
                    padding: '4px 12px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border:
                      arrivalScope === 'ALL'
                        ? '1px solid var(--color-roles-primary)'
                        : '1px solid var(--color-roles-outline-variant)',
                    backgroundColor:
                      arrivalScope === 'ALL'
                        ? 'rgba(8, 126, 139, 0.1)'
                        : 'var(--color-roles-surface)',
                    color:
                      arrivalScope === 'ALL'
                        ? 'var(--color-roles-primary)'
                        : 'var(--color-roles-on-surface-variant)',
                  }}
                >
                  All {data.children.length} wards at once
                </button>
              </div>
            )}

            {/* Student Identity Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <h2
                  className="sp-pd-child-name"
                  style={{
                    fontFamily: 'var(--typography-title-large-fontfamily)',
                    fontSize: '20px',
                    fontWeight: 700,
                    color: 'var(--color-roles-on-surface)',
                    margin: 0,
                    lineHeight: 1.2,
                  }}
                >
                  {currentChild.studentName}
                </h2>
                <div
                  className="sp-pd-child-meta"
                  style={{
                    fontSize: '13px',
                    color: 'var(--color-roles-on-surface-variant)',
                    marginTop: '3px',
                  }}
                >
                  Class: {currentChild.className} &middot; ID: {currentChild.studentNumber}
                </div>
              </div>

              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontSize: '11px',
                  fontWeight: 600,
                  backgroundColor: '#f0fdf4',
                  color: '#166534',
                  border: '1px solid #bbf7d0',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    width: '5px',
                    height: '5px',
                    borderRadius: '50%',
                    backgroundColor: '#16a34a',
                  }}
                />
                {currentChild.enrollmentStatus}
              </span>
            </div>

            {/* Confirm Gate Arrival Interface */}
            <StudentCheckinCard
              studentId={currentChild.studentId}
              studentName={currentChild.studentName}
              studentNumber={currentChild.studentNumber}
              scope={arrivalScope}
              onScopeChange={setArrivalScope}
              onSelectStudent={setSelectedStudentId}
              hideWardSelector
              parentEmail={parentEmail}
              allStudents={data.children.map((c) => ({
                studentId: c.studentId,
                studentName: c.studentName,
                studentNumber: c.studentNumber,
              }))}
              onArrivalConfirmed={loadDashboard}
            />
          </section>
        )}

        {/* ========================================================
            5. SECTION 2: MY CHILDREN
            ======================================================== */}
        {!loading && isLinked && currentChild && (
          <section
            aria-labelledby="my-children-heading"
            className="sp-pd-card"
            style={{
              backgroundColor: 'var(--color-roles-surface)',
              border: '1px solid var(--color-roles-outline-color)',
              boxShadow: 'var(--effect-soft-shadow)',
              borderRadius: '8px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            {/* Section Header: Heading, Description & Manage Links Action Aligned Right */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '8px 16px',
              }}
            >
              <div>
                <h2
                  id="my-children-heading"
                  style={{
                    fontFamily: 'var(--typography-title-medium-fontfamily)',
                    fontSize: 'var(--typography-title-medium-fontsize)',
                    fontWeight: 700,
                    color: 'var(--color-roles-on-surface)',
                    margin: 0,
                  }}
                >
                  My Children
                </h2>
                <p
                  className="sp-pd-section-sub"
                  style={{
                    fontSize: '13px',
                    color: 'var(--color-roles-on-surface-variant)',
                    margin: '2px 0 0',
                  }}
                >
                  <span className="sp-pd-d-only">
                    Active student overview, current term attendance, and verified fee balances.
                  </span>
                  <span className="sp-pd-m-only">
                    Attendance and verified fee balances.
                  </span>
                </p>
              </div>

              <Link
                href="/records"
                style={{
                  fontSize: '13px',
                  color: 'var(--color-roles-primary)',
                  fontWeight: 600,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  paddingTop: '2px',
                }}
              >
                <span>Manage Links</span>
                <span>&rarr;</span>
              </Link>
            </div>

            <hr
              style={{
                border: 'none',
                borderTop: '1px solid var(--color-roles-outline-variant)',
                margin: 0,
              }}
            />

            {/* Section Body: TWO side-by-side panels */}
            <div
              className="sp-pd-panels-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '16px',
              }}
            >
              {/* Attendance panel */}
              <div
                className="sp-pd-panel"
                style={{
                  padding: '14px 16px',
                  backgroundColor: 'var(--color-roles-background)',
                  borderRadius: '6px',
                  border: '1px solid var(--color-roles-outline-variant)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      Attendance
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 500,
                      }}
                    >
                      {currentChild.attendance.periodLabel || 'Current Term'}
                    </span>
                  </div>

                  <div
                    style={{
                      fontSize: '15px',
                      fontWeight: 700,
                      color: 'var(--color-roles-on-surface)',
                      lineHeight: 1.3,
                    }}
                  >
                    {currentChild.attendance.hasRecords
                      ? `${currentChild.attendance.presentDays} of ${currentChild.attendance.totalDays} days (${currentChild.attendance.percentage}%)`
                      : 'Pending'}
                  </div>

                  <div
                    style={{
                      fontSize: '11px',
                      color: 'var(--color-roles-on-surface-variant)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <span>
                      {currentChild.attendance.hasRecords
                        ? 'Gate arrivals & staff sign-in'
                        : 'No attendance records for term'}
                    </span>
                  </div>
                </div>

                {/* View Full Records action inside Attendance panel */}
                <div
                  style={{
                    borderTop: '1px solid var(--color-roles-outline-variant)',
                    paddingTop: '10px',
                    marginTop: '2px',
                  }}
                >
                  <Link
                    href="/records"
                    style={{
                      fontSize: '13px',
                      color: 'var(--color-roles-primary)',
                      textDecoration: 'none',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <span>View Full Records</span>
                    <span>&rarr;</span>
                  </Link>
                </div>
              </div>

              {/* Fee Balance panel */}
              <div
                className="sp-pd-panel"
                style={{
                  padding: '14px 16px',
                  backgroundColor: 'var(--color-roles-background)',
                  borderRadius: '6px',
                  border: '1px solid var(--color-roles-outline-variant)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      Fee Balance
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 500,
                      }}
                    >
                      {currentChild.feeBalance.termName || 'Current Term'}
                    </span>
                  </div>

                  <div
                    style={{
                      fontSize: '15px',
                      fontWeight: 700,
                      color:
                        currentChild.feeBalance.isCleared && currentChild.feeBalance.hasCharges
                          ? '#2e7d32'
                          : currentChild.feeBalance.hasCharges
                            ? 'var(--color-roles-on-surface)'
                            : 'var(--color-roles-on-surface-variant)',
                      lineHeight: 1.3,
                    }}
                  >
                    {currentChild.feeBalance.formattedAmount}
                  </div>

                  {/* Fees fully settled status where applicable */}
                  <div
                    style={{
                      fontSize: '11px',
                      color: 'var(--color-roles-on-surface-variant)',
                      lineHeight: 1.3,
                    }}
                  >
                    {!currentChild.feeBalance.isConfigured ? (
                      <span style={{ color: '#b45309' }}>
                        Calendar setup pending
                      </span>
                    ) : !currentChild.feeBalance.hasCharges ? (
                      <span style={{ color: '#475569' }}>
                        No fee schedule assigned
                      </span>
                    ) : currentChild.feeBalance.isCleared ? (
                      <span style={{ color: '#2e7d32', fontWeight: 600 }}>
                        ✓ Fees fully settled
                      </span>
                    ) : (
                      <span style={{ color: '#b91c1c', fontWeight: 600 }}>
                        {currentChild.feeBalance.note || 'Payment outstanding'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Pay Fees action inside Fee Balance panel, retaining the selected student's ID */}
                <div
                  style={{
                    borderTop: '1px solid var(--color-roles-outline-variant)',
                    paddingTop: '10px',
                    marginTop: '2px',
                    display: 'flex',
                    justifyContent: 'flex-start',
                  }}
                >
                  <Link
                    href={`/pay?studentId=${currentChild.studentId}`}
                    style={{
                      padding: '6px 14px',
                      backgroundColor: 'var(--color-roles-primary)',
                      color: 'var(--color-roles-on-primary)',
                      fontSize: '12px',
                      fontWeight: 600,
                      borderRadius: '4px',
                      textDecoration: 'none',
                      boxShadow: 'var(--effect-soft-shadow)',
                      display: 'inline-block',
                    }}
                  >
                    Pay Fees
                  </Link>
                </div>
              </div>
            </div>

            {/* Sibling Pending Request Callout (If parent has active links AND a pending request) */}
            {data.pendingRequests && data.pendingRequests.length > 0 && (
              <div
                style={{
                  padding: '14px 18px',
                  backgroundColor: 'rgba(230, 81, 0, 0.08)',
                  border: '1px solid rgba(230, 81, 0, 0.3)',
                  borderRadius: '6px',
                  color: 'var(--color-roles-on-surface)',
                  fontSize: '13px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <div>
                  <strong>Pending Verification:</strong> Link request for{' '}
                  {data.pendingRequests.map((r, i) => (
                    <span key={r.id}>
                      {i > 0 && ', '}
                      <strong>{r.studentName}</strong> ({r.studentNumber})
                    </span>
                  ))}{' '}
                  is awaiting staff review.
                </div>
                <Link
                  href="/records"
                  style={{
                    color: '#e65100',
                    fontWeight: 700,
                    textDecoration: 'underline',
                  }}
                >
                  View in Records &rarr;
                </Link>
              </div>
            )}
          </section>
        )}

        {/* ========================================================
            5. ACCESS STATE: VERIFICATION PENDING
            ======================================================== */}
        {!loading && isPending && (
          <section
            aria-labelledby="pending-verification-heading"
            style={{
              backgroundColor: 'var(--color-roles-surface)',
              border: '1px solid var(--color-roles-outline-color)',
              boxShadow: 'var(--effect-soft-shadow)',
              borderRadius: '8px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div>
              <h2
                id="pending-verification-heading"
                style={{
                  fontFamily: 'var(--typography-title-medium-fontfamily)',
                  fontSize: 'var(--typography-title-medium-fontsize)',
                  fontWeight: 700,
                  color: 'var(--color-roles-on-surface)',
                  margin: '0 0 6px',
                }}
              >
                Student Verification in Progress
              </h2>
              <p
                style={{
                  fontFamily: 'var(--typography-body-medium-fontfamily)',
                  fontSize: 'var(--typography-body-medium-fontsize)',
                  color: 'var(--color-roles-on-surface-variant)',
                  margin: 0,
                  lineHeight: 1.5,
                }}
              >
                You have submitted a student linking request. School staff must review and approve your request before access to attendance and fee records can be granted.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {data?.pendingRequests.map((req) => (
                <div
                  key={req.id}
                  style={{
                    padding: '12px 16px',
                    borderRadius: '6px',
                    border: '1px solid var(--color-roles-outline-variant)',
                    backgroundColor: 'var(--color-roles-background)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '8px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--color-roles-on-surface)' }}>
                      {req.studentName}
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--color-roles-on-surface-variant)' }}>
                      Student ID: {req.studentNumber} &bull; Class: {req.studentClass}
                    </div>
                  </div>

                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: '12px',
                      fontSize: '11px',
                      fontWeight: 700,
                      backgroundColor: 'rgba(230, 81, 0, 0.1)',
                      color: '#e65100',
                    }}
                  >
                    PENDING STAFF REVIEW
                  </span>
                </div>
              ))}
            </div>

            <div>
              <Link
                href="/records"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: 'var(--color-roles-primary)',
                  textDecoration: 'none',
                }}
              >
                View Request Status in Records &rarr;
              </Link>
            </div>
          </section>
        )}

        {/* ========================================================
            6. ACCESS STATE: UNLINKED PARENT
            ======================================================== */}
        {!loading && isUnlinked && (
          <section
            aria-labelledby="unlinked-parent-heading"
            style={{
              backgroundColor: 'var(--color-roles-surface)',
              border: '1px solid var(--color-roles-outline-color)',
              boxShadow: 'var(--effect-soft-shadow)',
              borderRadius: '8px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div>
              <h2
                id="unlinked-parent-heading"
                style={{
                  fontFamily: 'var(--typography-title-medium-fontfamily)',
                  fontSize: 'var(--typography-title-medium-fontsize)',
                  fontWeight: 700,
                  color: 'var(--color-roles-on-surface)',
                  margin: '0 0 6px',
                }}
              >
                Link Your Child to SchoolPass
              </h2>
              <p
                style={{
                  fontFamily: 'var(--typography-body-medium-fontfamily)',
                  fontSize: 'var(--typography-body-medium-fontsize)',
                  color: 'var(--color-roles-on-surface-variant)',
                  margin: 0,
                  lineHeight: 1.5,
                }}
              >
                {data?.isEmailVerified
                  ? "Your parent email is verified. To view your child's verified attendance, fee balances, and confirm daily gate arrival, connect your account to your child using their official Student Number."
                  : "To view your child's verified attendance, fee balances, and confirm daily gate arrival, connect your account to your child using their official Student Number."}
              </p>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <Link
                href="/records"
                style={{
                  padding: '10px 20px',
                  backgroundColor: 'var(--color-roles-primary)',
                  color: 'var(--color-roles-on-primary)',
                  fontSize: '14px',
                  fontWeight: 600,
                  borderRadius: '6px',
                  textDecoration: 'none',
                  boxShadow: 'var(--effect-soft-shadow)',
                }}
              >
                Link Child via Student Number &rarr;
              </Link>

              <span style={{ fontSize: '13px', color: 'var(--color-roles-on-surface-variant)' }}>
                Need your child&apos;s Student Number? Contact the school front desk.
              </span>
            </div>
          </section>
        )}

        {/* ========================================================
            7. ASK THE SCHOOL (Compact, non-dominating section)
            ======================================================== */}
        <section
          aria-labelledby="ask-school-heading"
          className="sp-pd-card"
          style={{
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-color)',
            boxShadow: 'var(--effect-soft-shadow)',
            borderRadius: '12px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div>
              <h2
                id="ask-school-heading"
                style={{
                  fontFamily: 'var(--typography-title-medium-fontfamily)',
                  fontSize: 'var(--typography-title-medium-fontsize)',
                  fontWeight: 700,
                  color: 'var(--color-roles-on-surface)',
                  margin: 0,
                }}
              >
                Ask the School
              </h2>
              <p
                className="sp-pd-section-sub"
                style={{
                  fontSize: '13px',
                  color: 'var(--color-roles-on-surface-variant)',
                  margin: '4px 0 0',
                }}
              >
                <span className="sp-pd-d-only">
                  Get direct answers about official school policies, uniform guidelines, term calendar, and closing times.
                </span>
                <span className="sp-pd-m-only">
                  Ask about school policies, uniform, calendar, and closing times.
                </span>
              </p>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="sp-pd-office-btn"
                onClick={() => openOfficeModal('')}
                style={{
                  padding: '8px 14px',
                  backgroundColor: 'var(--color-roles-background)',
                  border: '1px solid var(--color-roles-outline-color)',
                  color: 'var(--color-roles-primary)',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  borderRadius: '8px',
                  cursor: 'pointer',
                }}
              >
                Ask the Office &rarr;
              </button>
            </div>
          </div>

          {/* Ask the School Questions (4 default, expand to 8, auto-close hidden answers) */}
          <AskSchoolQuestions onOpenOffice={openOfficeModal} />
        </section>

        {/* ========================================================
            8. RECENT ACTIVITY (Meaningful only, omitted if empty)
            ======================================================== */}
        {!loading && data?.recentActivity && data.recentActivity.length > 0 && (
          <section
            aria-labelledby="recent-activity-heading"
            className="sp-parent-activity-section"
            style={{
              backgroundColor: 'var(--color-roles-surface)',
              border: '1px solid var(--color-roles-outline-color)',
              boxShadow: 'var(--effect-soft-shadow)',
              borderRadius: '8px',
              padding: '20px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <style>{`
              @media (max-width: 640px) {
                .sp-parent-activity-section {
                  padding: 16px !important;
                }
                .sp-parent-activity-heading {
                  font-size: var(--typography-title-medium-fontsize) !important;
                }
                .sp-parent-activity-row {
                  padding: 10px !important;
                  gap: 8px !important;
                  align-items: center !important;
                }
                .sp-parent-activity-icon {
                  width: 28px !important;
                  height: 28px !important;
                }
                .sp-parent-activity-detail {
                  white-space: normal !important;
                  word-break: break-word !important;
                  overflow: visible !important;
                  text-overflow: unset !important;
                  font-size: 11.5px !important;
                  line-height: 1.4 !important;
                }
                .sp-parent-activity-status {
                  width: auto !important;
                  min-width: 54px !important;
                  font-size: 10px !important;
                  padding: 2px 6px !important;
                }
              }
            `}</style>
            {/* Section Header: Recent Activity on left, View full history on right */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <div>
                <h2
                  id="recent-activity-heading"
                  className="sp-parent-activity-heading"
                  style={{
                    fontFamily: 'var(--typography-title-medium-fontfamily)',
                    fontSize: '15px',
                    fontWeight: 700,
                    color: 'var(--color-roles-on-surface)',
                    margin: 0,
                  }}
                >
                  Recent Activity
                </h2>
                <p
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-roles-on-surface-variant)',
                    margin: '2px 0 0',
                  }}
                >
                  Latest gate arrivals and fee payments.
                </p>
              </div>

              <Link
                href="/records"
                style={{
                  fontSize: '12.5px',
                  fontWeight: 600,
                  color: 'var(--color-roles-primary)',
                  textDecoration: 'none',
                }}
              >
                View full history &rarr;
              </Link>
            </div>

            {/* Activity List: Newest activity first */}
            {(() => {
              const allActivities = data.recentActivity;
              const totalActivityItems = allActivities.length;
              const totalActivityPages = Math.max(
                1,
                Math.ceil(totalActivityItems / RECENT_ACTIVITY_PAGE_SIZE)
              );
              const currentActivityPage = Math.min(
                Math.max(1, activityPage),
                totalActivityPages
              );
              const activityStartIndex =
                (currentActivityPage - 1) * RECENT_ACTIVITY_PAGE_SIZE;
              const pagedActivities = allActivities.slice(
                activityStartIndex,
                activityStartIndex + RECENT_ACTIVITY_PAGE_SIZE
              );
              const activityStartItem =
                totalActivityItems === 0 ? 0 : activityStartIndex + 1;
              const activityEndItem = activityStartIndex + pagedActivities.length;

              return (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {pagedActivities.map((act: RecentActivityItem) => {
                      const isArrival = act.type === 'ARRIVAL';
                      const isPayment = act.type === 'PAYMENT';

                      // Format Date: e.g. "24 Nov 2026"
                      const parsedDate = new Date(act.date);
                      const formattedDate = !isNaN(parsedDate.getTime())
                        ? parsedDate.toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                        : act.date;

                      // Format Time: e.g. "7:42 AM" (actual check-in time recorded at gate)
                      const formattedTime = act.checkinTime
                        ? act.checkinTime.replace(/^0/, '')
                        : isArrival && !isNaN(parsedDate.getTime()) && (parsedDate.getHours() !== 0 || parsedDate.getMinutes() !== 0)
                          ? parsedDate.toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true,
                          })
                          : undefined;

                      // Format Amount: e.g. "₦70,000"
                      const formattedAmount = act.amount
                        ? act.amount.replace(/\.00$/, '')
                        : undefined;

                      // Detail line beneath title: e.g. "24 Nov 2026 · 7:42 AM" or "14 Nov 2026 · ₦70,000"
                      const detailParts: string[] = [formattedDate];
                      if (isArrival && formattedTime) {
                        detailParts.push(formattedTime);
                      } else if (isPayment && formattedAmount) {
                        detailParts.push(formattedAmount);
                      }
                      if (data.children && data.children.length > 1 && act.studentName) {
                        detailParts.push(act.studentName);
                      }
                      const detailText = detailParts.join(' · ');

                      // Status indicator
                      const statusRaw = act.status || (isArrival ? 'CONFIRMED' : 'SUCCESSFUL');
                      const statusText =
                        isPayment && (statusRaw === 'SUCCESSFUL' || statusRaw === 'Paid')
                          ? 'Paid'
                          : isArrival && (statusRaw === 'CONFIRMED' || statusRaw === 'Confirmed')
                            ? 'Confirmed'
                            : act.statusLabel || statusRaw;

                      const isSuccess = statusText === 'Confirmed' || statusText === 'Paid';
                      const isPending = statusRaw === 'PENDING' || statusText === 'Pending';
                      const isFailed = statusRaw === 'FAILED' || statusText === 'Failed';

                      const statusColor = isSuccess
                        ? '#047857'
                        : isPending
                          ? '#b45309'
                          : isFailed
                            ? '#b91c1c'
                            : 'var(--color-roles-on-surface-variant)';
                      const statusBg = isSuccess
                        ? 'rgba(5, 150, 105, 0.1)'
                        : isPending
                          ? 'rgba(217, 119, 6, 0.1)'
                          : isFailed
                            ? 'rgba(220, 38, 38, 0.1)'
                            : 'var(--color-roles-surface-variant)';
                      const statusBorder = isSuccess
                        ? 'rgba(5, 150, 105, 0.2)'
                        : isPending
                          ? 'rgba(217, 119, 6, 0.2)'
                          : isFailed
                            ? 'rgba(220, 38, 38, 0.2)'
                            : 'var(--color-roles-outline-variant)';

                      return (
                        <div
                          key={act.id}
                          className="sp-parent-activity-row"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '11px 14px',
                            backgroundColor: 'var(--color-roles-background)',
                            borderRadius: '6px',
                            border: '1px solid var(--color-roles-outline-variant)',
                            gap: '12px',
                          }}
                        >
                          {/* Left side: Subtle icon, bold title, and date/detail beneath */}
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px',
                              minWidth: 0,
                            }}
                          >
                            {/* Subtle, consistent icon */}
                            <div
                              className="sp-parent-activity-icon"
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '6px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                backgroundColor: isArrival
                                  ? 'rgba(4, 76, 56, 0.08)'
                                  : 'rgba(5, 150, 105, 0.1)',
                                color: isArrival
                                  ? 'var(--color-roles-primary)'
                                  : '#059669',
                              }}
                              aria-hidden="true"
                            >
                              {isArrival ? (
                                /* Subtle Arrival gate check-in icon */
                                <svg
                                  width="16"
                                  height="16"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                  <circle cx="8.5" cy="7" r="4" />
                                  <polyline points="17 11 19 13 23 9" />
                                </svg>
                              ) : (
                                /* Subtle Payment card icon */
                                <svg
                                  width="16"
                                  height="16"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <rect x="2" y="5" width="20" height="14" rx="2" />
                                  <line x1="2" y1="10" x2="22" y2="10" />
                                </svg>
                              )}
                            </div>

                            {/* Content block: bold title, date & detail beneath */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                              <span
                                style={{
                                  fontWeight: 700,
                                  fontSize: '13.5px',
                                  color: 'var(--color-roles-on-surface)',
                                  lineHeight: 1.3,
                                }}
                              >
                                {isArrival ? 'Morning Arrival' : 'Fee Payment'}
                              </span>
                              <span
                                style={{
                                  fontSize: '12px',
                                  color: 'var(--color-roles-on-surface-variant)',
                                  lineHeight: 1.3,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {detailText}
                              </span>
                            </div>
                          </div>

                          {/* Right side: Status indicator vertically aligned */}
                          <span
                            className="sp-parent-activity-status"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '88px',
                              boxSizing: 'border-box',
                              textAlign: 'center',
                              fontSize: '11.5px',
                              fontWeight: 600,
                              padding: '3px 8px',
                              borderRadius: '4px',
                              backgroundColor: statusBg,
                              color: statusColor,
                              border: `1px solid ${statusBorder}`,
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                            }}
                          >
                            {statusText}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Pagination Controls */}
                  {totalActivityItems > RECENT_ACTIVITY_PAGE_SIZE && (
                    <nav
                      aria-label="Recent activity pagination"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingTop: '12px',
                        borderTop: '1px solid var(--color-roles-outline-variant)',
                        flexWrap: 'wrap',
                        gap: '10px',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '12px',
                          color: 'var(--color-roles-on-surface-variant)',
                          fontWeight: 500,
                        }}
                      >
                        Showing {activityStartItem}&ndash;{activityEndItem} of {totalActivityItems}
                      </span>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          type="button"
                          aria-label="Previous activities page"
                          title="Previous page"
                          disabled={currentActivityPage <= 1}
                          onClick={() => setActivityPage((p) => Math.max(1, p - 1))}
                          style={{
                            width: '34px',
                            height: '34px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: '6px',
                            border: '1px solid var(--color-roles-outline-color)',
                            backgroundColor: 'var(--color-roles-surface)',
                            color: 'var(--color-roles-on-surface)',
                            cursor: currentActivityPage <= 1 ? 'not-allowed' : 'pointer',
                            opacity: currentActivityPage <= 1 ? 0.45 : 1,
                          }}
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <polyline points="15 18 9 12 15 6" />
                          </svg>
                        </button>

                        <span
                          className="sp-parent-activity-detail"
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            color: 'var(--color-roles-on-surface)',
                            minWidth: '84px',
                            textAlign: 'center',
                          }}
                        >
                          Page {currentActivityPage} of {totalActivityPages}
                        </span>

                        <button
                          type="button"
                          aria-label="Next activities page"
                          title="Next page"
                          disabled={currentActivityPage >= totalActivityPages}
                          onClick={() =>
                            setActivityPage((p) => Math.min(totalActivityPages, p + 1))
                          }
                          style={{
                            width: '34px',
                            height: '34px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: '6px',
                            border: '1px solid var(--color-roles-outline-color)',
                            backgroundColor: 'var(--color-roles-surface)',
                            color: 'var(--color-roles-on-surface)',
                            cursor:
                              currentActivityPage >= totalActivityPages
                                ? 'not-allowed'
                                : 'pointer',
                            opacity: currentActivityPage >= totalActivityPages ? 0.45 : 1,
                          }}
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <polyline points="9 18 15 12 9 6" />
                          </svg>
                        </button>
                      </div>
                    </nav>
                  )}
                </>
              );
            })()}
          </section>
        )}
      </div>

      <AskOfficeModal
        isOpen={officeModalOpen}
        onClose={() => setOfficeModalOpen(false)}
        whatsappNumber={frontDeskWhatsapp}
        frontDeskEmail={frontDeskEmail}
        initialQuestion={officeInitialQuestion}
      />
    </div>
  );
}

