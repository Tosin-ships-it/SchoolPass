'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { markAnswerReportReviewedAction } from './actions';

export interface AnswerReportRow {
  id: string;
  question: string;
  answer: string;
  reason: 'WRONG' | 'OUTDATED' | 'NO_ANSWER' | 'OTHER';
  note: string | null;
  status: 'OPEN' | 'REVIEWED';
  createdAt: string;
  reviewedAt: string | null;
}

interface Props {
  initialReports: AnswerReportRow[];
  onNavigateToInfo?: () => void;
}

const REASON_LABELS: Record<AnswerReportRow['reason'], string> = {
  WRONG: 'Wrong information',
  OUTDATED: 'Outdated information',
  NO_ANSWER: "Didn't answer my question",
  OTHER: 'Other',
};

export function AnswerReportsManager({ initialReports, onNavigateToInfo }: Props) {
  const [reports, setReports] = useState<AnswerReportRow[]>(initialReports);
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'REVIEWED'>('OPEN');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleMarkReviewed = (reportId: string) => {
    setError(null);
    startTransition(async () => {
      const res = await markAnswerReportReviewedAction(reportId);
      if (!res.success) {
        setError(res.error || 'Failed to update report status.');
        return;
      }
      const reviewedAt = new Date().toISOString();
      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId ? { ...r, status: 'REVIEWED', reviewedAt } : r
        )
      );
    });
  };

  const openCount = reports.filter((r) => r.status === 'OPEN').length;
  const reviewedCount = reports.filter((r) => r.status === 'REVIEWED').length;

  const visibleReports = reports.filter((r) =>
    filter === 'ALL' ? true : r.status === filter
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <style>{`
        @media (max-width: 640px) {
          .sp-arm-filter-btn {
            padding: 6px 11px !important;
            font-size: 12px !important;
          }
          .sp-arm-card {
            padding: 14px !important;
            word-break: break-word !important;
          }
        }
      `}</style>
      {error && (
        <div
          role="alert"
          style={{
            padding: '12px 16px',
            borderRadius: '8px',
            backgroundColor: 'var(--color-roles-error-container)',
            color: 'var(--color-roles-on-error-container)',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {/* Filter Tabs */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {(
            [
              { value: 'OPEN', label: `Open (${openCount})` },
              { value: 'REVIEWED', label: `Reviewed (${reviewedCount})` },
              { value: 'ALL', label: `All (${reports.length})` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                className="sp-arm-filter-btn"
                onClick={() => setFilter(tab.value)}
                style={{
                  padding: '7px 14px',
                  borderRadius: '999px',
                  border: active
                    ? '1.5px solid var(--color-roles-primary)'
                    : '1px solid var(--color-roles-outline-color)',
                  backgroundColor: active
                    ? 'rgba(8, 126, 139, 0.1)'
                    : 'var(--color-roles-surface)',
                  color: active
                    ? 'var(--color-roles-primary)'
                    : 'var(--color-roles-on-surface-variant)',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {onNavigateToInfo ? (
          <button
            type="button"
            onClick={onNavigateToInfo}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--color-roles-primary)',
              cursor: 'pointer',
            }}
          >
            Update Approved School Info &rarr;
          </button>
        ) : (
          <Link
            href="/info"
            style={{
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--color-roles-primary)',
              textDecoration: 'none',
            }}
          >
            Update Approved School Info &rarr;
          </Link>
        )}
      </div>

      {/* Reports List */}
      {visibleReports.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-color)',
            borderRadius: '10px',
            padding: '28px',
            textAlign: 'center',
            color: 'var(--color-roles-on-surface-variant)',
            fontSize: '13px',
          }}
        >
          {filter === 'OPEN'
            ? 'No open wrong-answer reports awaiting review.'
            : 'No answer reports match this filter.'}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {visibleReports.map((report) => {
            const isOpen = report.status === 'OPEN';
            return (
              <article
                key={report.id}
                className="sp-arm-card"
                style={{
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '10px',
                  padding: '18px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '2px 9px',
                        borderRadius: '999px',
                        backgroundColor: isOpen
                          ? 'rgba(217, 119, 6, 0.12)'
                          : 'rgba(5, 150, 105, 0.1)',
                        color: isOpen ? '#b45309' : '#047857',
                      }}
                    >
                      {isOpen ? 'Open' : 'Reviewed'}
                    </span>
                    <span
                      style={{
                        fontSize: '11.5px',
                        fontWeight: 600,
                        padding: '2px 9px',
                        borderRadius: '999px',
                        backgroundColor: 'var(--color-roles-background)',
                        border: '1px solid var(--color-roles-outline-variant)',
                        color: 'var(--color-roles-on-surface-variant)',
                      }}
                    >
                      {REASON_LABELS[report.reason]}
                    </span>
                    <span style={{ fontSize: '12px', color: 'var(--color-roles-on-surface-variant)' }}>
                      {new Date(report.createdAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  {isOpen && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleMarkReviewed(report.id)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: 'var(--color-roles-primary)',
                        color: '#ffffff',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: isPending ? 'wait' : 'pointer',
                      }}
                    >
                      Mark Reviewed
                    </button>
                  )}
                </div>

                <div style={{ fontSize: '13.5px', fontWeight: 700 }}>
                  Question: &ldquo;{report.question}&rdquo;
                </div>
                <div
                  style={{
                    fontSize: '13px',
                    lineHeight: 1.55,
                    padding: '10px 12px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--color-roles-background)',
                    border: '1px solid var(--color-roles-outline-variant)',
                    color: 'var(--color-roles-on-surface)',
                  }}
                >
                  <strong>Reported Answer:</strong> {report.answer}
                </div>
                {report.note && (
                  <div style={{ fontSize: '12.5px', color: 'var(--color-roles-on-surface-variant)' }}>
                    <strong>Parent note:</strong> {report.note}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
