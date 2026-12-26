'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AdjustmentModal } from './AdjustmentModal';
import { OfflinePaymentModal } from './OfflinePaymentModal';
import { FeeTemplateManager } from './FeeTemplateManager';
import { RefundsManager, type RefundPaymentItem } from './RefundsManager';
import {
  OFFLINE_PAYMENT_METHOD_LABELS,
} from '@/lib/payments/offline-options';
import type {
  FeeDirectoryHistoryItem,
  FeeDirectoryStudent,
  PaymentsDirectoryStudent,
} from '@/lib/payments/offline';
import type {
  FeeAssignmentStudentPreview,
  FeeTemplate,
} from '@/lib/payments/templates';

interface PaymentsManagerProps {
  mode: 'admin' | 'frontdesk';
  initialStudents: PaymentsDirectoryStudent[];
  directoryError?: string;
  initialTemplates: FeeTemplate[];
  initialOnlinePayments?: RefundPaymentItem[];
  assignmentStudents: FeeAssignmentStudentPreview[];
  classes: string[];
  sessions: string[];
  storageError?: string;
  dataError?: string;
}

type PaymentsTab = 'directory' | 'templates' | 'refunds';

function formatMoney(amount?: string | null): string {
  const value = Number(amount ?? 0);
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function historyTypeLabel(item: FeeDirectoryHistoryItem): string {
  if (item.type === 'OFFLINE_PAYMENT') return 'Offline payment';
  if (item.type === 'ADJUSTMENT') return 'Adjustment';
  return 'Charge';
}

function historyDetail(item: FeeDirectoryHistoryItem): string {
  if (item.type === 'OFFLINE_PAYMENT' && item.method) {
    return `${OFFLINE_PAYMENT_METHOD_LABELS[item.method]} \u00b7 Ref: ${item.reference ?? '-'}`;
  }
  if (item.type === 'ADJUSTMENT' && item.adjustmentDirection) {
    return item.adjustmentDirection === 'credit' ? 'Credit or waiver' : 'Debit';
  }
  return 'Fee charge';
}

function isDetailedStudent(student: PaymentsDirectoryStudent): student is FeeDirectoryStudent {
  return 'history' in student;
}

function SummaryTile({ label, value, emphasis }: { label: string; value: string; emphasis?: boolean }) {
  return (
    <div
      style={{
        padding: '14px',
        borderRadius: '8px',
        border: '1px solid var(--color-roles-outline-color)',
        backgroundColor: 'var(--color-roles-surface)',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
      }}
    >
      <span style={{ fontSize: '12px', color: 'var(--color-roles-on-surface-variant)' }}>
        {label}
      </span>
      <span
        style={{
          fontSize: emphasis ? '22px' : '17px',
          fontWeight: 700,
          color: emphasis ? 'var(--color-roles-primary)' : 'var(--color-roles-on-surface)',
        }}
      >
        {value}
      </span>
    </div>
  );
}

export function PaymentsManager({
  mode,
  initialStudents,
  directoryError,
  initialTemplates,
  initialOnlinePayments = [],
  assignmentStudents,
  classes,
  sessions,
  storageError,
  dataError,
}: PaymentsManagerProps) {
  const router = useRouter();
  const isAdmin = mode === 'admin';
  const [tab, setTab] = useState<PaymentsTab>('directory');
  const [students, setStudents] = useState(initialStudents);
  const [selectedId, setSelectedId] = useState<string | null>(initialStudents[0]?.id ?? null);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [paymentStudent, setPaymentStudent] = useState<FeeDirectoryStudent | null>(null);
  const [adjustmentStudent, setAdjustmentStudent] = useState<FeeDirectoryStudent | null>(null);
  const [frontDeskModalStudent, setFrontDeskModalStudent] =
    useState<PaymentsDirectoryStudent | null>(null);
  const [adminMobileModalOpen, setAdminMobileModalOpen] = useState(false);

  useEffect(() => {
    if (!frontDeskModalStudent && !adminMobileModalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setFrontDeskModalStudent(null);
        setAdminMobileModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [frontDeskModalStudent, adminMobileModalOpen]);

  useEffect(() => {
    setStudents(initialStudents);
    setSelectedId((current) => {
      if (current && initialStudents.some((student) => student.id === current)) return current;
      return initialStudents[0]?.id ?? null;
    });
  }, [initialStudents]);

  const configuredClasses = classes.map((cls) => cls.trim()).filter(Boolean);
  const configuredClassSet = new Set(configuredClasses);
  const extraStudentClasses = Array.from(
    new Set(
      students
        .map((student) => student.className.trim())
        .filter((cls) => Boolean(cls) && !configuredClassSet.has(cls))
    )
  ).sort((a, b) => a.localeCompare(b));
  const availableClasses = [...Array.from(configuredClassSet), ...extraStudentClasses];

  const filteredStudents = students.filter((student) => {
    if (classFilter && student.className !== classFilter) return false;
    const query = search.trim().toLowerCase();
    if (!query) return true;
    return (
      student.name.toLowerCase().includes(query) ||
      student.studentNumber.toLowerCase().includes(query) ||
      student.className.toLowerCase().includes(query)
    );
  });

  const selected = students.find((student) => student.id === selectedId) ?? null;
  const selectedDetail = selected && isDetailedStudent(selected) ? selected : null;

  function renderAdminDetailBody(detail: FeeDirectoryStudent) {
    return (
      <>
        {detail.summary ? (
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '10px',
              }}
            >
              <SummaryTile
                label="Outstanding balance"
                value={formatMoney(detail.summary.amountDue)}
                emphasis
              />
              <SummaryTile
                label="Current term balance"
                value={formatMoney(detail.summary.currentTermBalance)}
              />
              <SummaryTile
                label="Earlier term arrears"
                value={formatMoney(detail.summary.earlierTermsArrears)}
              />
              <SummaryTile
                label="Credit balance"
                value={formatMoney(detail.summary.creditBalance)}
              />
              <SummaryTile
                label="Total charges"
                value={formatMoney(detail.summary.totalCharges)}
              />
              <SummaryTile
                label="Total paid"
                value={formatMoney(detail.summary.totalPaid)}
              />
            </div>

            <div>
              <h3 style={{ margin: '0 0 8px 0', fontSize: '15px' }}>
                Term Breakdown
              </h3>
              {detail.summary.termBreakdown.length === 0 ? (
                <p
                  style={{
                    margin: 0,
                    fontSize: '13px',
                    color: 'var(--color-roles-on-surface-variant)',
                  }}
                >
                  No started term charges are recorded for this student.
                </p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      fontSize: '12px',
                      minWidth: '560px',
                    }}
                  >
                    <thead>
                      <tr style={{ textAlign: 'left', color: 'var(--color-roles-on-surface-variant)' }}>
                        <th style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-color)' }}>Term</th>
                        <th style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-color)' }}>Net charges</th>
                        <th style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-color)' }}>Adjustments</th>
                        <th style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-color)' }}>Paid</th>
                        <th style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-color)' }}>Outstanding</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.summary.termBreakdown.map((term) => (
                        <tr key={term.termId}>
                          <td style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-variant)' }}>
                            <strong>{term.termName}</strong>
                            {term.isCurrentTerm ? ' (current)' : ''}
                          </td>
                          <td style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-variant)' }}>
                            {formatMoney(term.charges)}
                          </td>
                          <td style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-variant)' }}>
                            {formatMoney(term.adjustments)}
                          </td>
                          <td style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-variant)' }}>
                            {formatMoney(term.paid)}
                          </td>
                          <td style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-variant)', fontWeight: 700 }}>
                            {formatMoney(term.outstanding)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        ) : (
          <div
            style={{
              padding: '16px',
              borderRadius: '6px',
              border: '1px solid var(--color-roles-error)',
              backgroundColor: 'rgba(179, 38, 30, 0.08)',
              color: 'var(--color-roles-error)',
              fontSize: '13px',
            }}
          >
            {detail.balanceError ?? 'The balance is unavailable for this student.'}
          </div>
        )}

        <div>
          <h3 style={{ margin: '0 0 8px 0', fontSize: '15px' }}>Payment History</h3>
          {detail.history.length === 0 ? (
            <p
              style={{
                margin: 0,
                fontSize: '13px',
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              No fee ledger entries have been recorded for this student.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '12px',
                  minWidth: '700px',
                }}
              >
                <thead>
                  <tr style={{ textAlign: 'left', color: 'var(--color-roles-on-surface-variant)' }}>
                    <th style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-color)' }}>Date</th>
                    <th style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-color)' }}>Type</th>
                    <th style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-color)' }}>Details</th>
                    <th style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-color)' }}>Amount</th>
                    <th style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-color)' }}>Recorded by</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.history.map((item) => (
                    <tr key={item.id}>
                      <td style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-variant)', whiteSpace: 'nowrap' }}>
                        {formatDate(item.createdAt)}
                      </td>
                      <td style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-variant)' }}>
                        {historyTypeLabel(item)}
                      </td>
                      <td style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-variant)' }}>
                        <div style={{ fontWeight: 600 }}>{historyDetail(item)}</div>
                        {item.note && (
                          <div style={{ color: 'var(--color-roles-on-surface-variant)', marginTop: '2px' }}>
                            {item.note}
                          </div>
                        )}
                        <div style={{ color: 'var(--color-roles-on-surface-variant)', marginTop: '2px' }}>
                          Term: {item.termId}
                        </div>
                      </td>
                      <td style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-variant)', whiteSpace: 'nowrap', fontWeight: 700 }}>
                        {formatMoney(item.amount)}
                      </td>
                      <td style={{ padding: '8px', borderBottom: '1px solid var(--color-roles-outline-variant)' }}>
                        {item.recordedBy}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </>
    );
  }

  function handleRecorded(text: string) {
    setPaymentStudent(null);
    setAdjustmentStudent(null);
    setMessage({ type: 'success', text });
    router.refresh();
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <style>{`
        .sp-fd-fee-m-only {
          display: none;
        }
        .sp-fd-fee-mobile-list {
          display: none;
        }
        .sp-admin-fee-modal-overlay {
          display: none;
        }
        @media (max-width: 640px) {
          .sp-admin-fee-detail-inline {
            display: none !important;
          }
          .sp-admin-fee-modal-overlay {
            display: flex !important;
          }
          .sp-fd-fee-d-only {
            display: none !important;
          }
          .sp-fd-fee-m-only {
            display: inline !important;
          }
          .sp-fd-fee-section {
            padding: 14px !important;
            gap: 12px !important;
          }
          .sp-fd-fee-title {
            font-size: 16px !important;
          }
          .sp-fd-fee-count {
            font-size: 11.5px !important;
            padding: 4px 8px !important;
          }
          .sp-fd-fee-filters {
            gap: 8px !important;
          }
          .sp-fd-fee-search {
            flex: 1 1 100% !important;
            font-size: 13px !important;
            padding: 9px 12px !important;
          }
          .sp-fd-fee-select {
            flex: 1 1 100% !important;
            width: 100% !important;
            min-width: 0 !important;
            font-size: 13px !important;
            padding: 9px 36px 9px 12px !important;
            appearance: none !important;
            -webkit-appearance: none !important;
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%235f6368' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E") !important;
            background-repeat: no-repeat !important;
            background-position: right 12px center !important;
            background-size: 16px 16px !important;
          }
          .sp-fd-fee-desktop-table {
            display: none !important;
          }
          .sp-fd-fee-mobile-list {
            display: flex !important;
            flex-direction: column;
          }
          .sp-admin-fee-tabs {
            flex-wrap: nowrap !important;
            gap: 6px !important;
            width: 100% !important;
          }
          .sp-admin-fee-tab {
            flex: 1 1 auto !important;
            padding: 7px 8px !important;
            font-size: 11.5px !important;
            text-align: center !important;
            white-space: nowrap !important;
          }
        }
      `}</style>
      {message && (
        <div
          role="status"
          style={{
            padding: '14px 16px',
            border: `1px solid ${
              message.type === 'success'
                ? 'var(--color-roles-primary)'
                : 'var(--color-roles-error)'
            }`,
            backgroundColor:
              message.type === 'success'
                ? 'rgba(46, 125, 50, 0.08)'
                : 'rgba(179, 38, 30, 0.08)',
            color:
              message.type === 'success'
                ? 'var(--color-roles-primary)'
                : 'var(--color-roles-error)',
            borderRadius: '8px',
            fontSize: '13px',
          }}
        >
          {message.text}
        </div>
      )}

      {directoryError && (
        <div
          role="alert"
          style={{
            padding: '14px 16px',
            border: '1px solid var(--color-roles-error)',
            backgroundColor: 'rgba(179, 38, 30, 0.08)',
            color: 'var(--color-roles-error)',
            borderRadius: '8px',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <span>{directoryError}</span>
          {isAdmin && (
            <Link
              href="/settings"
              style={{
                color: 'var(--color-roles-primary)',
                fontWeight: 700,
                textDecoration: 'underline',
              }}
            >
              Configure in Settings &rarr;
            </Link>
          )}
        </div>
      )}

      {isAdmin && (
        <div
          role="tablist"
          aria-label="Fee management sections"
          className="sp-admin-fee-tabs"
          style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'directory'}
            className="sp-admin-fee-tab"
            onClick={() => setTab('directory')}
            style={{
              padding: '9px 16px',
              borderRadius: '6px',
              border: '1px solid var(--color-roles-outline-color)',
              backgroundColor:
                tab === 'directory' ? 'var(--color-roles-primary)' : 'transparent',
              color:
                tab === 'directory'
                  ? 'var(--color-roles-on-primary)'
                  : 'var(--color-roles-on-surface)',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <span className="sp-fd-fee-d-only">Student Directory</span>
            <span className="sp-fd-fee-m-only">Directory</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'templates'}
            className="sp-admin-fee-tab"
            onClick={() => setTab('templates')}
            style={{
              padding: '9px 16px',
              borderRadius: '6px',
              border: '1px solid var(--color-roles-outline-color)',
              backgroundColor:
                tab === 'templates' ? 'var(--color-roles-primary)' : 'transparent',
              color:
                tab === 'templates'
                  ? 'var(--color-roles-on-primary)'
                  : 'var(--color-roles-on-surface)',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <span className="sp-fd-fee-d-only">Fee Templates &amp; Charges</span>
            <span className="sp-fd-fee-m-only">Templates</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'refunds'}
            className="sp-admin-fee-tab"
            onClick={() => setTab('refunds')}
            style={{
              padding: '9px 16px',
              borderRadius: '6px',
              border: '1px solid var(--color-roles-outline-color)',
              backgroundColor:
                tab === 'refunds' ? 'var(--color-roles-primary)' : 'transparent',
              color:
                tab === 'refunds'
                  ? 'var(--color-roles-on-primary)'
                  : 'var(--color-roles-on-surface)',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <span className="sp-fd-fee-d-only">Online Payments &amp; Refunds</span>
            <span className="sp-fd-fee-m-only">Refunds</span>
          </button>
        </div>
      )}

      {tab === 'refunds' && isAdmin ? (
        <RefundsManager initialPayments={initialOnlinePayments} />
      ) : tab === 'templates' && isAdmin ? (
        <FeeTemplateManager
          initialTemplates={initialTemplates}
          students={assignmentStudents}
          classes={classes}
          sessions={sessions}
          storageError={storageError}
          dataError={dataError}
        />
      ) : !isAdmin ? (
        <section
          aria-labelledby="fee-directory-title"
          className="sp-fd-fee-section"
          style={{
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-color)',
            borderRadius: '10px',
            boxShadow: 'var(--effect-soft-shadow)',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div>
              <h2
                id="fee-directory-title"
                className="sp-fd-fee-title"
                style={{
                  margin: '0 0 4px 0',
                  fontSize: '18px',
                  fontWeight: 700,
                  color: 'var(--color-roles-on-surface)',
                }}
              >
                Student Directory
              </h2>
              <p
                style={{
                  margin: 0,
                  fontSize: '12.5px',
                  color: 'var(--color-roles-on-surface-variant)',
                  lineHeight: 1.5,
                }}
              >
                <span className="sp-fd-fee-d-only">
                  Active students only. Click any student to view full fee details.
                </span>
                <span className="sp-fd-fee-m-only">
                  Active students only. Tap any student for details.
                </span>
              </p>
            </div>
            <div
              className="sp-fd-fee-count"
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--color-roles-on-surface-variant)',
                backgroundColor: 'var(--color-roles-surface-container)',
                padding: '5px 10px',
                borderRadius: '999px',
              }}
            >
              {filteredStudents.length} of {students.length} student
              {students.length === 1 ? '' : 's'}
            </div>
          </div>

          <div
            className="sp-fd-fee-filters"
            style={{
              display: 'flex',
              gap: '10px',
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search student name, number, or class"
              aria-label="Search students"
              className="sp-fd-fee-search"
              style={{
                flex: '1 1 260px',
                minWidth: 0,
                boxSizing: 'border-box',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid var(--color-roles-outline-color)',
                backgroundColor: 'var(--color-roles-surface)',
                color: 'var(--color-roles-on-surface)',
                fontSize: '14px',
              }}
            />
            {availableClasses.length > 0 && (
              <select
                value={classFilter}
                onChange={(event) => setClassFilter(event.target.value)}
                aria-label="Filter by class"
                className="sp-fd-fee-select"
                style={{
                  flex: '0 0 auto',
                  padding: '10px 36px 10px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-surface)',
                  color: 'var(--color-roles-on-surface)',
                  fontSize: '13.5px',
                  minWidth: '150px',
                  appearance: 'none',
                  WebkitAppearance: 'none',
                  backgroundImage:
                    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%235f6368' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E\")",
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 12px center',
                  backgroundSize: '16px 16px',
                  cursor: 'pointer',
                }}
              >
                <option value="">All classes</option>
                {availableClasses.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            )}
          </div>

          {filteredStudents.length === 0 ? (
            <div
              style={{
                padding: '28px',
                borderRadius: '8px',
                border: '1px dashed var(--color-roles-outline-color)',
                color: 'var(--color-roles-on-surface-variant)',
                fontSize: '13px',
                textAlign: 'center',
              }}
            >
              {students.length === 0
                ? 'No active students are available.'
                : 'No student matches this search.'}
            </div>
          ) : (
            <>
            <div className="sp-fd-fee-desktop-table" style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '13.5px',
                }}
              >
                <thead>
                  <tr
                    style={{
                      textAlign: 'left',
                      borderBottom: '1px solid var(--color-roles-outline-color)',
                      color: 'var(--color-roles-on-surface-variant)',
                      fontSize: '11.5px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.03em',
                    }}
                  >
                    <th style={{ padding: '10px 12px', fontWeight: 700 }}>Student</th>
                    <th style={{ padding: '10px 12px', fontWeight: 700 }}>Student Number</th>
                    <th style={{ padding: '10px 12px', fontWeight: 700 }}>Class</th>
                    <th style={{ padding: '10px 12px', fontWeight: 700, textAlign: 'right' }}>
                      Paid Fees
                    </th>
                    <th style={{ padding: '10px 12px', fontWeight: 700, textAlign: 'right' }}>
                      Outstanding Balance
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => {
                    const outstandingBalance = isDetailedStudent(student)
                      ? student.summary?.amountDue ?? null
                      : student.outstandingBalance;
                    const totalPaid = isDetailedStudent(student)
                      ? student.summary?.totalPaid ?? null
                      : student.totalPaid ?? null;
                    const paidNum = totalPaid !== null ? Number(totalPaid) : null;
                    const balanceNum =
                      outstandingBalance !== null ? Number(outstandingBalance) : null;
                    const isCleared = balanceNum !== null && balanceNum <= 0;

                    return (
                      <tr
                        key={student.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setFrontDeskModalStudent(student)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setFrontDeskModalStudent(student);
                          }
                        }}
                        style={{
                          borderBottom: '1px solid var(--color-roles-outline-variant)',
                          cursor: 'pointer',
                        }}
                      >
                        <td
                          style={{
                            padding: '12px',
                            fontWeight: 700,
                            color: 'var(--color-roles-on-surface)',
                          }}
                        >
                          {student.name}
                        </td>
                        <td
                          style={{
                            padding: '12px',
                            color: 'var(--color-roles-on-surface-variant)',
                            whiteSpace: 'nowrap',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {student.studentNumber}
                        </td>
                        <td
                          style={{
                            padding: '12px',
                            color: 'var(--color-roles-on-surface-variant)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {student.className}
                        </td>
                        <td
                          style={{
                            padding: '12px',
                            textAlign: 'right',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {totalPaid !== null ? (
                            <span
                              style={{
                                fontWeight: 600,
                                fontVariantNumeric: 'tabular-nums',
                                color:
                                  paidNum !== null && paidNum > 0
                                    ? '#15803d'
                                    : 'var(--color-roles-on-surface-variant)',
                              }}
                            >
                              {formatMoney(totalPaid)}
                            </span>
                          ) : (
                            <span
                              style={{
                                fontSize: '12px',
                                fontWeight: 600,
                                color: 'var(--color-roles-on-surface-variant)',
                              }}
                            >
                              &mdash;
                            </span>
                          )}
                        </td>
                        <td
                          style={{
                            padding: '12px',
                            textAlign: 'right',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {outstandingBalance !== null ? (
                            <span
                              style={{
                                fontWeight: 700,
                                fontVariantNumeric: 'tabular-nums',
                                color: isCleared
                                  ? '#15803d'
                                  : 'var(--color-roles-primary)',
                              }}
                            >
                              {formatMoney(outstandingBalance)}
                            </span>
                          ) : (
                            <span
                              title={
                                !isDetailedStudent(student)
                                  ? student.balanceError ?? undefined
                                  : undefined
                              }
                              style={{
                                fontSize: '12px',
                                fontWeight: 600,
                                color: 'var(--color-roles-error)',
                              }}
                            >
                              Unavailable
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List (replaces horizontal-scroll table on <= 640px) */}
            <div className="sp-fd-fee-mobile-list">
              {filteredStudents.map((student, idx) => {
                const outstandingBalance = isDetailedStudent(student)
                  ? student.summary?.amountDue ?? null
                  : student.outstandingBalance;
                const totalPaid = isDetailedStudent(student)
                  ? student.summary?.totalPaid ?? null
                  : student.totalPaid ?? null;
                const balanceNum =
                  outstandingBalance !== null ? Number(outstandingBalance) : null;
                const isCleared = balanceNum !== null && balanceNum <= 0;

                return (
                  <div
                    key={student.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setFrontDeskModalStudent(student)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setFrontDeskModalStudent(student);
                      }
                    }}
                    style={{
                      padding: '12px 2px',
                      borderBottom:
                        idx < filteredStudents.length - 1
                          ? '1px solid var(--color-roles-outline-variant)'
                          : 'none',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: '14px',
                          color: 'var(--color-roles-on-surface)',
                          lineHeight: 1.3,
                        }}
                      >
                        {student.name}
                      </div>
                      <div
                        style={{
                          fontSize: '12px',
                          color: 'var(--color-roles-on-surface-variant)',
                          marginTop: '2px',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {student.studentNumber} &bull; {student.className}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      {outstandingBalance !== null ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
                          <span
                            style={{
                              fontWeight: 700,
                              fontSize: '14px',
                              fontVariantNumeric: 'tabular-nums',
                              color: isCleared
                                ? '#15803d'
                                : 'var(--color-roles-primary)',
                            }}
                          >
                            {formatMoney(outstandingBalance)}
                          </span>
                          {totalPaid !== null && (
                            <span
                              style={{
                                fontSize: '11.5px',
                                fontWeight: 600,
                                fontVariantNumeric: 'tabular-nums',
                                color: '#15803d',
                              }}
                            >
                              Paid: {formatMoney(totalPaid)}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            color: 'var(--color-roles-error)',
                          }}
                        >
                          Unavailable
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            </>
          )}
        </section>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '16px',
            alignItems: 'start',
          }}
        >
          <section
            aria-labelledby="fee-directory-title"
            style={{
              backgroundColor: 'var(--color-roles-surface)',
              border: '1px solid var(--color-roles-outline-color)',
              borderRadius: '8px',
              boxShadow: 'var(--effect-soft-shadow)',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div>
              <h2
                id="fee-directory-title"
                style={{ margin: '0 0 4px 0', fontSize: '18px', color: 'var(--color-roles-on-surface)' }}
              >
                Student Directory
              </h2>
              <p
                style={{
                  margin: 0,
                  fontSize: '12px',
                  color: 'var(--color-roles-on-surface-variant)',
                  lineHeight: 1.5,
                }}
              >
                Active students only. Search by name or student number.
              </p>
            </div>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search student name or number"
              aria-label="Search students"
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 12px',
                borderRadius: '6px',
                border: '1px solid var(--color-roles-outline-color)',
                backgroundColor: 'var(--color-roles-surface)',
                color: 'var(--color-roles-on-surface)',
                fontSize: '14px',
              }}
            />

            <div style={{ fontSize: '12px', color: 'var(--color-roles-on-surface-variant)' }}>
              {filteredStudents.length} of {students.length} student
              {students.length === 1 ? '' : 's'}
            </div>

            {filteredStudents.length === 0 ? (
              <div
                style={{
                  padding: '24px',
                  borderRadius: '6px',
                  border: '1px dashed var(--color-roles-outline-color)',
                  color: 'var(--color-roles-on-surface-variant)',
                  fontSize: '13px',
                  textAlign: 'center',
                }}
              >
                {students.length === 0
                  ? 'No active students are available.'
                  : 'No student matches this search.'}
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  maxHeight: '620px',
                  overflowY: 'auto',
                }}
              >
                {filteredStudents.map((student) => {
                  const isSelected = student.id === selectedId;
                  const outstandingBalance = isDetailedStudent(student)
                    ? student.summary?.amountDue ?? null
                    : student.outstandingBalance;
                  return (
                    <button
                      key={student.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(student.id);
                        setAdminMobileModalOpen(true);
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '12px',
                        borderRadius: '6px',
                        border: `1px solid ${
                          isSelected
                            ? 'var(--color-roles-primary)'
                            : 'var(--color-roles-outline-color)'
                        }`,
                        backgroundColor: isSelected
                          ? 'rgba(46, 125, 50, 0.08)'
                          : 'transparent',
                        color: 'var(--color-roles-on-surface)',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                      }}
                    >
                      <span style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                        <span style={{ fontSize: '14px', fontWeight: 700 }}>{student.name}</span>
                        <span
                          style={{
                            fontSize: '12px',
                            color: 'var(--color-roles-on-surface-variant)',
                          }}
                        >
                          {student.studentNumber} &middot; {student.className}
                        </span>
                      </span>
                      <span
                        style={{
                          fontSize: '13px',
                          fontWeight: 700,
                          color: outstandingBalance
                            ? 'var(--color-roles-primary)'
                            : 'var(--color-roles-on-surface-variant)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {outstandingBalance
                          ? formatMoney(outstandingBalance)
                          : 'Unavailable'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {selected ? (
            <section
              className="sp-admin-fee-detail-inline"
              aria-labelledby="fee-student-title"
              style={{
                backgroundColor: 'var(--color-roles-surface)',
                border: '1px solid var(--color-roles-outline-color)',
                borderRadius: '8px',
                boxShadow: 'var(--effect-soft-shadow)',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '18px',
              }}
            >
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
                    id="fee-student-title"
                    style={{
                      margin: '0 0 4px 0',
                      fontSize: '20px',
                      color: 'var(--color-roles-on-surface)',
                    }}
                  >
                    {selected.name}
                  </h2>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '13px',
                      color: 'var(--color-roles-on-surface-variant)',
                    }}
                  >
                    {selected.studentNumber} &middot; {selected.className}
                  </p>
                </div>

                {isAdmin && selectedDetail && (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => setPaymentStudent(selectedDetail)}
                      disabled={!selectedDetail.summary}
                      style={{
                        padding: '9px 14px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: 'var(--color-roles-primary)',
                        color: 'var(--color-roles-on-primary)',
                        fontWeight: 700,
                        cursor: selectedDetail.summary ? 'pointer' : 'not-allowed',
                        opacity: selectedDetail.summary ? 1 : 0.55,
                      }}
                    >
                      Record Offline Payment
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdjustmentStudent(selectedDetail)}
                      disabled={!selectedDetail.summary}
                      style={{
                        padding: '9px 14px',
                        borderRadius: '6px',
                        border: '1px solid var(--color-roles-outline-color)',
                        backgroundColor: 'transparent',
                        color: 'var(--color-roles-on-surface)',
                        fontWeight: 700,
                        cursor: selectedDetail.summary ? 'pointer' : 'not-allowed',
                        opacity: selectedDetail.summary ? 1 : 0.55,
                      }}
                    >
                      Record Adjustment
                    </button>
                  </div>
                )}
              </div>

              {selectedDetail && renderAdminDetailBody(selectedDetail)}
            </section>
          ) : (
            <div
              className="sp-admin-fee-detail-inline"
              style={{
                backgroundColor: 'var(--color-roles-surface)',
                border: '1px dashed var(--color-roles-outline-color)',
                borderRadius: '8px',
                padding: '40px 24px',
                textAlign: 'center',
                color: 'var(--color-roles-on-surface-variant)',
                fontSize: '13px',
              }}
            >
              Select a student to view their balance and payment history.
            </div>
          )}
        </div>
      )}

      {paymentStudent && (
        <OfflinePaymentModal
          student={paymentStudent}
          onClose={() => setPaymentStudent(null)}
          onRecorded={() =>
            handleRecorded('Offline payment recorded. The student balance has been refreshed.')
          }
        />
      )}

      {adjustmentStudent && (
        <AdjustmentModal
          student={adjustmentStudent}
          onClose={() => setAdjustmentStudent(null)}
          onRecorded={() =>
            handleRecorded('Fee adjustment recorded. The student balance has been refreshed.')
          }
        />
      )}

      {isAdmin && adminMobileModalOpen && selected && (
        <div
          className="sp-admin-fee-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-fee-modal-title"
          onClick={() => setAdminMobileModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '640px',
              maxHeight: '86dvh',
              overflowY: 'auto',
              backgroundColor: 'var(--color-roles-surface)',
              borderRadius: '14px',
              border: '1px solid var(--color-roles-outline-color)',
              boxShadow: '0 20px 44px rgba(15, 23, 42, 0.22)',
              padding: '18px',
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
                gap: '12px',
              }}
            >
              <div>
                <h3
                  id="admin-fee-modal-title"
                  style={{
                    margin: 0,
                    fontSize: '18px',
                    fontWeight: 700,
                    color: 'var(--color-roles-on-surface)',
                  }}
                >
                  {selected.name}
                </h3>
                <p
                  style={{
                    margin: '3px 0 0 0',
                    fontSize: '12.5px',
                    color: 'var(--color-roles-on-surface-variant)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {selected.studentNumber} &bull; {selected.className}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdminMobileModalOpen(false)}
                aria-label="Close fee details"
                style={{
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-surface)',
                  color: 'var(--color-roles-on-surface)',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>

            {selectedDetail && (
              <>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setAdminMobileModalOpen(false);
                      setPaymentStudent(selectedDetail);
                    }}
                    disabled={!selectedDetail.summary}
                    style={{
                      padding: '9px 14px',
                      borderRadius: '6px',
                      border: 'none',
                      backgroundColor: 'var(--color-roles-primary)',
                      color: 'var(--color-roles-on-primary)',
                      fontWeight: 700,
                      cursor: selectedDetail.summary ? 'pointer' : 'not-allowed',
                      opacity: selectedDetail.summary ? 1 : 0.55,
                    }}
                  >
                    Record Offline Payment
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdminMobileModalOpen(false);
                      setAdjustmentStudent(selectedDetail);
                    }}
                    disabled={!selectedDetail.summary}
                    style={{
                      padding: '9px 14px',
                      borderRadius: '6px',
                      border: '1px solid var(--color-roles-outline-color)',
                      backgroundColor: 'transparent',
                      color: 'var(--color-roles-on-surface)',
                      fontWeight: 700,
                      cursor: selectedDetail.summary ? 'pointer' : 'not-allowed',
                      opacity: selectedDetail.summary ? 1 : 0.55,
                    }}
                  >
                    Record Adjustment
                  </button>
                </div>

                {renderAdminDetailBody(selectedDetail)}
              </>
            )}
          </div>
        </div>
      )}

      {!isAdmin && frontDeskModalStudent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fd-fee-modal-title"
          onClick={() => setFrontDeskModalStudent(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '640px',
              maxHeight: '86dvh',
              overflowY: 'auto',
              backgroundColor: 'var(--color-roles-surface)',
              borderRadius: '14px',
              border: '1px solid var(--color-roles-outline-color)',
              boxShadow: '0 20px 44px rgba(15, 23, 42, 0.22)',
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '12px',
              }}
            >
              <div>
                <h3
                  id="fd-fee-modal-title"
                  style={{
                    margin: 0,
                    fontSize: '18px',
                    fontWeight: 700,
                    color: 'var(--color-roles-on-surface)',
                  }}
                >
                  {frontDeskModalStudent.name}
                </h3>
                <p
                  style={{
                    margin: '3px 0 0 0',
                    fontSize: '12.5px',
                    color: 'var(--color-roles-on-surface-variant)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {frontDeskModalStudent.studentNumber} &bull; {frontDeskModalStudent.className}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFrontDeskModalStudent(null)}
                aria-label="Close fee details"
                style={{
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-surface)',
                  color: 'var(--color-roles-on-surface)',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>

            {frontDeskModalStudent.summary ? (
              <>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: '10px',
                  }}
                >
                  <div
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      border: '1px solid var(--color-roles-outline-color)',
                      backgroundColor: 'var(--color-roles-surface-container)',
                    }}
                  >
                    <div style={{ fontSize: '11.5px', color: 'var(--color-roles-on-surface-variant)', fontWeight: 600 }}>
                      Total Charged
                    </div>
                    <div style={{ fontSize: '16px', fontWeight: 700, marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
                      {formatMoney(frontDeskModalStudent.summary.totalCharges)}
                    </div>
                  </div>
                  <div
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      border: '1px solid rgba(21, 128, 61, 0.2)',
                      backgroundColor: 'rgba(21, 128, 61, 0.06)',
                    }}
                  >
                    <div style={{ fontSize: '11.5px', color: '#166534', fontWeight: 600 }}>
                      Total Paid
                    </div>
                    <div style={{ fontSize: '16px', fontWeight: 700, marginTop: '4px', color: '#15803d', fontVariantNumeric: 'tabular-nums' }}>
                      {formatMoney(frontDeskModalStudent.summary.totalPaid)}
                    </div>
                  </div>
                  <div
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      border: '1px solid var(--color-roles-outline-color)',
                      backgroundColor: 'var(--color-roles-surface-container)',
                    }}
                  >
                    <div style={{ fontSize: '11.5px', color: 'var(--color-roles-on-surface-variant)', fontWeight: 600 }}>
                      Outstanding Balance
                    </div>
                    <div
                      style={{
                        fontSize: '16px',
                        fontWeight: 700,
                        marginTop: '4px',
                        color:
                          Number(frontDeskModalStudent.summary.amountDue) <= 0
                            ? '#15803d'
                            : 'var(--color-roles-primary)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {formatMoney(frontDeskModalStudent.summary.amountDue)}
                    </div>
                  </div>
                </div>

                {frontDeskModalStudent.summary.termBreakdown.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <h4 style={{ margin: 0, fontSize: '13.5px', fontWeight: 700, color: 'var(--color-roles-on-surface)' }}>
                      Term Breakdown
                    </h4>
                    <div style={{ overflowX: 'auto', border: '1px solid var(--color-roles-outline-color)', borderRadius: '10px' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                        <thead>
                          <tr style={{ textAlign: 'left', backgroundColor: 'var(--color-roles-surface-container)' }}>
                            <th style={{ padding: '8px 10px', borderBottom: '1px solid var(--color-roles-outline-color)' }}>Term</th>
                            <th style={{ padding: '8px 10px', borderBottom: '1px solid var(--color-roles-outline-color)', textAlign: 'right' }}>Charged</th>
                            <th style={{ padding: '8px 10px', borderBottom: '1px solid var(--color-roles-outline-color)', textAlign: 'right' }}>Paid</th>
                            <th style={{ padding: '8px 10px', borderBottom: '1px solid var(--color-roles-outline-color)', textAlign: 'right' }}>Outstanding</th>
                          </tr>
                        </thead>
                        <tbody>
                          {frontDeskModalStudent.summary.termBreakdown.map((term) => (
                            <tr key={term.termId}>
                              <td style={{ padding: '8px 10px', borderBottom: '1px solid var(--color-roles-outline-variant)', fontWeight: 600 }}>
                                {term.termName}{' '}
                                {term.isCurrentTerm && (
                                  <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--color-roles-primary)', marginLeft: '4px' }}>
                                    (Current)
                                  </span>
                                )}
                              </td>
                              <td style={{ padding: '8px 10px', borderBottom: '1px solid var(--color-roles-outline-variant)', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                                {formatMoney(term.charges)}
                              </td>
                              <td style={{ padding: '8px 10px', borderBottom: '1px solid var(--color-roles-outline-variant)', textAlign: 'right', color: '#15803d', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                                {formatMoney(term.paid)}
                              </td>
                              <td style={{ padding: '8px 10px', borderBottom: '1px solid var(--color-roles-outline-variant)', textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                                {formatMoney(term.outstanding)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <h4 style={{ margin: 0, fontSize: '13.5px', fontWeight: 700, color: 'var(--color-roles-on-surface)' }}>
                    Fee &amp; Payment Details
                  </h4>
                  {(frontDeskModalStudent.history?.length ?? 0) === 0 ? (
                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-roles-on-surface-variant)' }}>
                      No fee charges or payments recorded yet for this student.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {frontDeskModalStudent.history?.map((item) => {
                        const isPayment = item.type === 'OFFLINE_PAYMENT';
                        return (
                          <div
                            key={item.id}
                            style={{
                              padding: '10px 12px',
                              borderRadius: '10px',
                              border: '1px solid var(--color-roles-outline-variant)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'flex-start',
                              gap: '12px',
                            }}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <span
                                  style={{
                                    fontSize: '10.5px',
                                    fontWeight: 700,
                                    padding: '2px 7px',
                                    borderRadius: '999px',
                                    backgroundColor: isPayment
                                      ? 'rgba(21, 128, 61, 0.1)'
                                      : 'rgba(8, 126, 139, 0.1)',
                                    color: isPayment ? '#15803d' : 'var(--color-roles-primary)',
                                  }}
                                >
                                  {item.type.replace('_', ' ')}
                                </span>
                                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-roles-on-surface)' }}>
                                  {item.note || 'Fee entry'}
                                </span>
                              </div>
                              <div style={{ fontSize: '11.5px', color: 'var(--color-roles-on-surface-variant)', marginTop: '4px' }}>
                                Term: {item.termId} &bull; {new Date(item.createdAt).toLocaleDateString()} &bull; Recorded by {item.recordedBy}
                                {item.method ? ` (${item.method})` : ''}
                                {item.reference ? ` · Ref: ${item.reference}` : ''}
                              </div>
                            </div>
                            <span
                              style={{
                                fontSize: '13.5px',
                                fontWeight: 700,
                                whiteSpace: 'nowrap',
                                fontVariantNumeric: 'tabular-nums',
                                color: isPayment ? '#15803d' : 'var(--color-roles-on-surface)',
                              }}
                            >
                              {formatMoney(item.amount)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-roles-error)' }}>
                {frontDeskModalStudent.balanceError || 'Detailed fee breakdown is unavailable for this student.'}
              </p>
            )}

            <div
              style={{
                borderTop: '1px solid var(--color-roles-outline-variant)',
                paddingTop: '12px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <span style={{ fontSize: '11.5px', color: 'var(--color-roles-on-surface-variant)' }}>
                Read-only Front Desk view.
              </span>
              <button
                type="button"
                onClick={() => setFrontDeskModalStudent(null)}
                style={{
                  border: 'none',
                  backgroundColor: 'var(--color-roles-primary)',
                  color: 'var(--color-roles-on-primary)',
                  borderRadius: '8px',
                  padding: '8px 16px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
