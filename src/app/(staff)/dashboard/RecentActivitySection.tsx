'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type {
  AdminActivityCategory,
  AdminRecentActivityItem,
} from './recentActivity';

const PAGE_SIZE = 6;

interface Props {
  items: AdminRecentActivityItem[];
  title?: string;
  subtitle?: string;
}

export function RecentActivitySection({
  items,
  title = 'Recent Activity',
  subtitle = 'Latest student numbers, guardian links, payments, attendance, and gate code events.',
}: Props) {
  const [page, setPage] = useState(1);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const pageItems = items.slice(startIndex, startIndex + PAGE_SIZE);
  const startItem = totalItems === 0 ? 0 : startIndex + 1;
  const endItem = startIndex + pageItems.length;

  return (
    <section
      aria-labelledby="admin-recent-activity-heading"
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
          .sp-staff-activity-row {
            padding: 10px !important;
            gap: 8px !important;
            align-items: center !important;
          }
          .sp-staff-activity-icon {
            width: 28px !important;
            height: 28px !important;
          }
          .sp-staff-activity-detail {
            white-space: normal !important;
            word-break: break-word !important;
            overflow: visible !important;
            text-overflow: unset !important;
            font-size: 11.5px !important;
            line-height: 1.4 !important;
          }
          .sp-staff-activity-status {
            width: auto !important;
            min-width: 54px !important;
            font-size: 10px !important;
            padding: 2px 6px !important;
          }
          .sp-staff-activity-detail-extra {
            display: none !important;
          }
        }
      `}</style>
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
            id="admin-recent-activity-heading"
            style={{
              fontFamily: 'var(--typography-title-medium-fontfamily)',
              fontSize: 'var(--typography-title-medium-fontsize)',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface)',
              margin: 0,
            }}
          >
            {title}
          </h2>
          <p
            style={{
              fontSize: '12px',
              color: 'var(--color-roles-on-surface-variant)',
              margin: '2px 0 0',
            }}
          >
            {subtitle}
          </p>
        </div>
      </div>

      {totalItems === 0 ? (
        <div
          style={{
            padding: '24px 16px',
            textAlign: 'center',
            borderRadius: '6px',
            backgroundColor: 'var(--color-roles-background)',
            border: '1px solid var(--color-roles-outline-variant)',
            color: 'var(--color-roles-on-surface-variant)',
            fontSize: '13px',
          }}
        >
          No recent operational activity recorded yet.
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {pageItems.map((item) => {
              const iconTheme: Record<
                AdminActivityCategory,
                { bg: string; fg: string }
              > = {
                STUDENT_NUMBER: { bg: 'rgba(2, 132, 199, 0.1)', fg: '#0284c7' },
                GUARDIAN_LINK: { bg: 'rgba(13, 148, 136, 0.1)', fg: '#0f766e' },
                PAYMENT: { bg: 'rgba(5, 150, 105, 0.1)', fg: '#059669' },
                ATTENDANCE: { bg: 'rgba(79, 70, 229, 0.1)', fg: '#4f46e5' },
                GATE_CODE:
                  item.outcome === 'error'
                    ? { bg: 'rgba(220, 38, 38, 0.1)', fg: '#dc2626' }
                    : { bg: 'rgba(4, 76, 56, 0.08)', fg: 'var(--color-roles-primary)' },
              };

              const badgeColors =
                item.outcome === 'success'
                  ? {
                    color: '#047857',
                    bg: 'rgba(5, 150, 105, 0.1)',
                    border: 'rgba(5, 150, 105, 0.2)',
                  }
                  : item.outcome === 'error'
                    ? {
                      color: '#b91c1c',
                      bg: 'rgba(220, 38, 38, 0.1)',
                      border: 'rgba(220, 38, 38, 0.2)',
                    }
                    : item.outcome === 'warning'
                      ? {
                        color: '#b45309',
                        bg: 'rgba(217, 119, 6, 0.1)',
                        border: 'rgba(217, 119, 6, 0.2)',
                      }
                      : {
                        color: '#0369a1',
                        bg: 'rgba(2, 132, 199, 0.1)',
                        border: 'rgba(2, 132, 199, 0.2)',
                      };

              const theme = iconTheme[item.category];

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className="sp-staff-activity-row"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '11px 14px',
                    backgroundColor: 'var(--color-roles-background)',
                    borderRadius: '6px',
                    border: '1px solid var(--color-roles-outline-variant)',
                    gap: '12px',
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                >
                  {/* Left side: Category icon + Bold title + Timestamp & detail */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      minWidth: 0,
                    }}
                  >
                    <div
                      className="sp-staff-activity-icon"
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        backgroundColor: theme.bg,
                        color: theme.fg,
                      }}
                      aria-hidden="true"
                    >
                      {item.category === 'STUDENT_NUMBER' && (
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
                          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                          <line x1="19" y1="8" x2="19" y2="14" />
                          <line x1="22" y1="11" x2="16" y2="11" />
                        </svg>
                      )}
                      {item.category === 'GUARDIAN_LINK' && (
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
                          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                        </svg>
                      )}
                      {item.category === 'PAYMENT' && (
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
                      {item.category === 'ATTENDANCE' && (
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
                          <path d="M9 11l3 3L22 4" />
                          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                        </svg>
                      )}
                      {item.category === 'GATE_CODE' && (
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
                          {item.outcome === 'error' ? (
                            <>
                              <circle cx="12" cy="12" r="10" />
                              <line x1="12" y1="8" x2="12" y2="12" />
                              <line x1="12" y1="16" x2="12.01" y2="16" />
                            </>
                          ) : (
                            <>
                              <rect x="3" y="3" width="7" height="7" />
                              <rect x="14" y="3" width="7" height="7" />
                              <rect x="14" y="14" width="7" height="7" />
                              <rect x="3" y="14" width="7" height="7" />
                            </>
                          )}
                        </svg>
                      )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px',
                        minWidth: 0,
                      }}
                    >
                      <span
                        className="sp-staff-activity-detail"
                        style={{
                          fontWeight: 700,
                          fontSize: '13.5px',
                          color: 'var(--color-roles-on-surface)',
                          lineHeight: 1.3,
                        }}
                      >
                        {item.title}
                      </span>
                      <span
                        className="sp-staff-activity-detail"
                        style={{
                          fontSize: '12px',
                          color: 'var(--color-roles-on-surface-variant)',
                          lineHeight: 1.3,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        title={`${item.formattedTimestamp} · ${item.detail}`}
                      >
                        {item.formattedTimestamp}
                        <span className="sp-staff-activity-detail-extra">
                          {' '}
                          &middot; {item.detail}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Right side: Outcome status pill */}
                  <span
                    className="sp-staff-activity-status"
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
                      backgroundColor: badgeColors.bg,
                      color: badgeColors.color,
                      border: `1px solid ${badgeColors.border}`,
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                  >
                    {item.statusLabel}
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Pagination Controls */}
          {totalItems > PAGE_SIZE && (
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
                Showing {startItem}&ndash;{endItem} of {totalItems}
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  aria-label="Previous activities page"
                  title="Previous page"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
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
                    cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
                    opacity: currentPage <= 1 ? 0.45 : 1,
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
                  style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    color: 'var(--color-roles-on-surface)',
                    minWidth: '84px',
                    textAlign: 'center',
                  }}
                >
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  type="button"
                  aria-label="Next activities page"
                  title="Next page"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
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
                    cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                    opacity: currentPage >= totalPages ? 0.45 : 1,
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
      )}
    </section>
  );
}
