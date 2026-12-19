'use client';

import React, { useMemo, useState, useTransition } from 'react';
import type {
  AttendanceMarkStatus,
  AttendanceSheetResult,
  AttendanceSheetRow,
} from '@/lib/attendance/records';
import { getAttendanceSheetAction, markAttendanceAction } from './actions';

interface Props {
  initialSheet: AttendanceSheetResult;
  todayIso: string;
}

type StatusFilter = 'ALL' | 'PRESENT' | 'ABSENT';

export function AttendanceManager({ initialSheet, todayIso }: Props) {
  const [sheet, setSheet] = useState<AttendanceSheetResult>(initialSheet);
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const refreshSheet = (nextDateIso: string, nextClass: string) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await getAttendanceSheetAction(nextDateIso, nextClass || undefined);
      if (res.success && res.sheet) {
        setSheet(res.sheet);
      } else {
        setFeedback({
          type: 'error',
          text: res.error || 'Unable to load attendance sheet.',
        });
      }
    });
  };

  const handleDateChange = (nextDateIso: string) => {
    if (!nextDateIso) return;
    refreshSheet(nextDateIso, selectedClass);
  };

  const handleClassChange = (nextClass: string) => {
    setSelectedClass(nextClass);
    refreshSheet(sheet.dateIso, nextClass);
  };

  const handleMarkStudents = (studentIds: string[], status: AttendanceMarkStatus) => {
    if (studentIds.length === 0) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await markAttendanceAction({
        studentIds,
        dateIso: sheet.dateIso,
        status,
      });

      if (!res.success) {
        setFeedback({
          type: 'error',
          text: res.error || 'Failed to record attendance.',
        });
        return;
      }

      const refreshed = await getAttendanceSheetAction(
        sheet.dateIso,
        selectedClass || undefined
      );
      if (refreshed.success && refreshed.sheet) {
        setSheet(refreshed.sheet);
      }

      const label = status === 'PRESENT' ? 'Signed in (Present)' : 'Absent';
      const count = res.updatedCount ?? studentIds.length;
      setFeedback({
        type: 'success',
        text: `${label} updated for ${count} student${count === 1 ? '' : 's'}.`,
      });
    });
  };

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sheet.rows.filter((row: AttendanceSheetRow) => {
      if (statusFilter === 'PRESENT' && row.status !== 'PRESENT') return false;
      if (statusFilter === 'ABSENT' && row.status !== 'ABSENT') return false;

      if (q) {
        const matchesName = row.studentName.toLowerCase().includes(q);
        const matchesNum = row.studentNumber.toLowerCase().includes(q);
        const matchesClass = row.className.toLowerCase().includes(q);
        if (!matchesName && !matchesNum && !matchesClass) return false;
      }
      return true;
    });
  }, [sheet.rows, statusFilter, searchQuery]);

  const absentFilteredIds = useMemo(
    () => filteredRows.filter((r) => r.status === 'ABSENT').map((r) => r.studentId),
    [filteredRows]
  );

  return (
    <div className="sp-att-manager" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <style>{`
        .sp-att-mobile-list {
          display: none;
        }
        .sp-att-mgr-m-only {
          display: none;
        }
        @media (max-width: 640px) {
          .sp-att-manager {
            gap: 14px !important;
          }
          .sp-att-mgr-d-only {
            display: none !important;
          }
          .sp-att-mgr-m-only {
            display: inline !important;
          }
          .sp-att-counters {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 10px !important;
          }
          .sp-att-counter-card {
            padding: 12px !important;
          }
          .sp-att-counter-label {
            font-size: 10.5px !important;
          }
          .sp-att-counter-value {
            font-size: 18px !important;
          }
          .sp-att-controls-card {
            padding: 14px !important;
            gap: 12px !important;
          }
          .sp-att-controls-grid {
            grid-template-columns: 1fr !important;
            gap: 10px !important;
          }
          .sp-att-filter-tab {
            padding: 5px 10px !important;
            font-size: 11.5px !important;
          }
          .sp-att-bulk-btn {
            padding: 6px 10px !important;
            font-size: 11.5px !important;
          }
          .sp-att-table-header {
            padding: 14px !important;
          }
          .sp-att-table-subtitle {
            font-size: 11.5px !important;
            line-height: 1.4 !important;
          }
          .sp-att-desktop-table {
            display: none !important;
          }
          .sp-att-mobile-list {
            display: flex !important;
            flex-direction: column;
          }
        }
      `}</style>
      {/* Summary Counters */}
      <div
        className="sp-att-counters"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '12px',
        }}
      >
        <div
          className="sp-att-counter-card"
          style={{
            padding: '14px 16px',
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-color)',
            borderRadius: '8px',
            boxShadow: 'var(--effect-soft-shadow)',
          }}
        >
          <div className="sp-att-counter-label" style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-roles-on-surface-variant)' }}>
            Total Students
          </div>
          <div className="sp-att-counter-value" style={{ fontSize: '20px', fontWeight: 700, marginTop: '4px' }}>
            {sheet.counts.total}
          </div>
        </div>

        <div
          className="sp-att-counter-card"
          style={{
            padding: '14px 16px',
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-color)',
            borderRadius: '8px',
            boxShadow: 'var(--effect-soft-shadow)',
          }}
        >
          <div className="sp-att-counter-label" style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#166534' }}>
            Present
          </div>
          <div className="sp-att-counter-value" style={{ fontSize: '20px', fontWeight: 700, color: '#166534', marginTop: '4px' }}>
            {sheet.counts.present}
          </div>
        </div>

        <div
          className="sp-att-counter-card"
          style={{
            padding: '14px 16px',
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-color)',
            borderRadius: '8px',
            boxShadow: 'var(--effect-soft-shadow)',
          }}
        >
          <div className="sp-att-counter-label" style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#b91c1c' }}>
            <span className="sp-att-mgr-d-only">Absent (Not Signed In)</span>
            <span className="sp-att-mgr-m-only">Absent</span>
          </div>
          <div className="sp-att-counter-value" style={{ fontSize: '20px', fontWeight: 700, color: '#b91c1c', marginTop: '4px' }}>
            {sheet.counts.absent}
          </div>
        </div>
      </div>

      {/* Controls Card */}
      <div
        className="sp-att-controls-card"
        style={{
          padding: '16px 20px',
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          borderRadius: '8px',
          boxShadow: 'var(--effect-soft-shadow)',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div
          className="sp-att-controls-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: '12px',
            alignItems: 'end',
          }}
        >
          <div>
            <label
              htmlFor="attendance-date-input"
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--color-roles-on-surface-variant)',
                marginBottom: '4px',
              }}
            >
              Attendance Date
            </label>
            <input
              id="attendance-date-input"
              type="date"
              value={sheet.dateIso}
              max={todayIso}
              disabled={isPending}
              onChange={(e) => handleDateChange(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: '6px',
                border: '1px solid var(--color-roles-outline-color)',
                backgroundColor: 'var(--color-roles-background)',
                color: 'var(--color-roles-on-surface)',
                fontSize: '13px',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div>
            <label
              htmlFor="attendance-class-select"
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--color-roles-on-surface-variant)',
                marginBottom: '4px',
              }}
            >
              Filter by Class
            </label>
            <select
              id="attendance-class-select"
              value={selectedClass}
              disabled={isPending}
              onChange={(e) => handleClassChange(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: '6px',
                border: '1px solid var(--color-roles-outline-color)',
                backgroundColor: 'var(--color-roles-background)',
                color: 'var(--color-roles-on-surface)',
                fontSize: '13px',
                boxSizing: 'border-box',
              }}
            >
              <option value="">All Classes</option>
              {sheet.classes.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="attendance-search-input"
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--color-roles-on-surface-variant)',
                marginBottom: '4px',
              }}
            >
              Search Student
            </label>
            <input
              id="attendance-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Name or SP-YYYY-NNNN..."
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: '6px',
                border: '1px solid var(--color-roles-outline-color)',
                backgroundColor: 'var(--color-roles-background)',
                color: 'var(--color-roles-on-surface)',
                fontSize: '13px',
                boxSizing: 'border-box',
              }}
            />
          </div>
        </div>

        {/* Status Filter Tabs & Unresolved Bulk Actions */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            borderTop: '1px solid var(--color-roles-outline-variant)',
            paddingTop: '12px',
          }}
        >
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {(
              [
                { key: 'ALL', label: `All (${sheet.counts.total})`, mobileLabel: `All (${sheet.counts.total})` },
                { key: 'PRESENT', label: `Present (${sheet.counts.present})`, mobileLabel: `Present (${sheet.counts.present})` },
                { key: 'ABSENT', label: `Absent (${sheet.counts.absent})`, mobileLabel: `Absent (${sheet.counts.absent})` },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  className="sp-att-filter-tab"
                  onClick={() => setStatusFilter(tab.key)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '16px',
                    fontSize: '12px',
                    fontWeight: 600,
                    border: active
                      ? '1px solid var(--color-roles-primary)'
                      : '1px solid var(--color-roles-outline-variant)',
                    backgroundColor: active
                      ? 'var(--color-roles-primary)'
                      : 'var(--color-roles-background)',
                    color: active
                      ? 'var(--color-roles-on-primary)'
                      : 'var(--color-roles-on-surface)',
                    cursor: 'pointer',
                  }}
                >
                  <span className="sp-att-mgr-d-only">{tab.label}</span>
                  <span className="sp-att-mgr-m-only">{tab.mobileLabel}</span>
                </button>
              );
            })}
          </div>

          {absentFilteredIds.length > 0 && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={isPending}
                className="sp-att-bulk-btn"
                onClick={() => handleMarkStudents(absentFilteredIds, 'PRESENT')}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 600,
                  border: '1px solid #bbf7d0',
                  backgroundColor: '#f0fdf4',
                  color: '#166534',
                  cursor: isPending ? 'not-allowed' : 'pointer',
                }}
              >
                <span className="sp-att-mgr-d-only">Sign In {absentFilteredIds.length} Missing Students</span>
                <span className="sp-att-mgr-m-only">Sign In {absentFilteredIds.length}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Non-school day notice */}
      {!sheet.isSchoolDay && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '8px',
            backgroundColor: '#fffbeb',
            border: '1px solid #fde68a',
            color: '#92400e',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          Note: {sheet.formattedDate} falls on a weekend (non-school day).
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          style={{
            padding: '12px 16px',
            borderRadius: '8px',
            backgroundColor:
              feedback.type === 'success' ? '#f0fdf4' : '#fef2f2',
            border:
              feedback.type === 'success'
                ? '1px solid #bbf7d0'
                : '1px solid #fecaca',
            color: feedback.type === 'success' ? '#166534' : '#991b1b',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* Gate Arrivals & Staff Sign-In Table */}
      <div
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          borderRadius: '8px',
          boxShadow: 'var(--effect-soft-shadow)',
          overflow: 'hidden',
        }}
      >
        <div
          className="sp-att-table-header"
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--color-roles-outline-variant)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
              Gate Arrivals &amp; Sign-In &middot; {sheet.formattedDate}
            </h2>
            <p
              className="sp-att-table-subtitle"
              style={{
                margin: '2px 0 0',
                fontSize: '12px',
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              <span className="sp-att-mgr-d-only">
                Children signed in by parents or staff are Present. Children not signed in are Absent for the day.
              </span>
              <span className="sp-att-mgr-m-only">
                Signed-in students are Present; others are Absent.
              </span>
            </p>
          </div>
          {isPending && (
            <span style={{ fontSize: '12px', color: 'var(--color-roles-primary)', fontWeight: 600 }}>
              Saving...
            </span>
          )}
        </div>

        {filteredRows.length === 0 ? (
          <div
            style={{
              padding: '32px 20px',
              textAlign: 'center',
              color: 'var(--color-roles-on-surface-variant)',
              fontSize: '14px',
            }}
          >
            {sheet.rows.length === 0
              ? 'No active students found for the selected class.'
              : 'No students match the active filters.'}
          </div>
        ) : (
          <>
          <div className="sp-att-desktop-table" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr
                  style={{
                    backgroundColor: 'var(--color-roles-background)',
                    borderBottom: '1px solid var(--color-roles-outline-variant)',
                    fontSize: '11px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    color: 'var(--color-roles-on-surface-variant)',
                  }}
                >
                  <th style={{ padding: '10px 16px' }}>Student</th>
                  <th style={{ padding: '10px 16px' }}>Class</th>
                  <th style={{ padding: '10px 16px' }}>Status &amp; Source</th>
                  <th style={{ padding: '10px 16px', textAlign: 'right' }}>Staff Sign-In</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => {
                  const isPresent = row.status === 'PRESENT';

                  return (
                    <tr
                      key={row.studentId}
                      style={{
                        borderBottom: '1px solid var(--color-roles-outline-variant)',
                      }}
                    >
                      <td style={{ padding: '12px 16px', verticalAlign: 'middle' }}>
                        <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--color-roles-on-surface)' }}>
                          {row.studentName}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--color-roles-on-surface-variant)' }}>
                          {row.studentNumber}
                        </div>
                      </td>

                      <td style={{ padding: '12px 16px', fontSize: '13px', verticalAlign: 'middle' }}>
                        {row.className}
                      </td>

                      <td style={{ padding: '12px 16px', verticalAlign: 'middle' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 8px',
                              borderRadius: '12px',
                              fontSize: '11px',
                              fontWeight: 700,
                              backgroundColor: isPresent ? '#f0fdf4' : '#fef2f2',
                              color: isPresent ? '#166534' : '#991b1b',
                              border: isPresent ? '1px solid #bbf7d0' : '1px solid #fecaca',
                            }}
                          >
                            {row.status}
                          </span>

                          {row.parentConfirmedTime ? (
                            <span style={{ fontSize: '11px', color: '#047857', fontWeight: 600 }}>
                              Signed in by parent at {row.parentConfirmedTime}
                            </span>
                          ) : row.source === 'STAFF' && isPresent ? (
                            <span style={{ fontSize: '11px', color: 'var(--color-roles-on-surface-variant)' }}>
                              Signed in by staff{row.recordedByStaffName ? ` (${row.recordedByStaffName})` : ''}
                            </span>
                          ) : (
                            <span style={{ fontSize: '11px', color: 'var(--color-roles-on-surface-variant)' }}>
                              Not signed in
                            </span>
                          )}
                        </div>
                      </td>

                      <td style={{ padding: '12px 16px', textAlign: 'right', verticalAlign: 'middle' }}>
                        <div style={{ display: 'inline-flex', gap: '8px', alignItems: 'center' }}>
                          {!isPresent ? (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleMarkStudents([row.studentId], 'PRESENT')}
                              style={{
                                padding: '6px 12px',
                                borderRadius: '6px',
                                fontSize: '12px',
                                fontWeight: 700,
                                cursor: isPending ? 'not-allowed' : 'pointer',
                                border: '1px solid #15803d',
                                backgroundColor: '#16a34a',
                                color: '#ffffff',
                              }}
                            >
                              Sign In
                            </button>
                          ) : row.source === 'STAFF' ? (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleMarkStudents([row.studentId], 'ABSENT')}
                              style={{
                                padding: '6px 12px',
                                borderRadius: '6px',
                                fontSize: '12px',
                                fontWeight: 700,
                                cursor: isPending ? 'not-allowed' : 'pointer',
                                border: '1px solid #fecaca',
                                backgroundColor: '#fef2f2',
                                color: '#991b1b',
                              }}
                            >
                              Mark Absent
                            </button>
                          ) : (
                            <span style={{ fontSize: '11.5px', color: '#047857', fontWeight: 600 }}>
                              Signed in (Gate)
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List (replaces horizontal-scroll table on <= 640px) */}
          <div className="sp-att-mobile-list">
            {filteredRows.map((row, idx) => {
              const isPresent = row.status === 'PRESENT';

              return (
                <div
                  key={row.studentId}
                  style={{
                    padding: '14px',
                    borderBottom:
                      idx < filteredRows.length - 1
                        ? '1px solid var(--color-roles-outline-variant)'
                        : 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '10px',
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
                        {row.studentName}
                      </div>
                      <div
                        style={{
                          fontSize: '12px',
                          color: 'var(--color-roles-on-surface-variant)',
                          marginTop: '2px',
                        }}
                      >
                        {row.studentNumber} &bull; {row.className}
                      </div>
                    </div>

                    <span
                      style={{
                        display: 'inline-block',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        fontSize: '10.5px',
                        fontWeight: 700,
                        backgroundColor: isPresent ? '#f0fdf4' : '#fef2f2',
                        color: isPresent ? '#166534' : '#991b1b',
                        border: isPresent ? '1px solid #bbf7d0' : '1px solid #fecaca',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      {row.status}
                    </span>
                  </div>

                  <div style={{ fontSize: '11px', color: row.parentConfirmedTime ? '#047857' : 'var(--color-roles-on-surface-variant)', fontWeight: row.parentConfirmedTime ? 600 : 400 }}>
                    {row.parentConfirmedTime
                      ? `Signed in by parent at ${row.parentConfirmedTime}`
                      : row.source === 'STAFF' && isPresent
                        ? `Signed in by staff${row.recordedByStaffName ? ` (${row.recordedByStaffName})` : ''}`
                        : 'Not signed in'}
                  </div>

                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-start', marginTop: '2px' }}>
                    {!isPresent ? (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleMarkStudents([row.studentId], 'PRESENT')}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: isPending ? 'not-allowed' : 'pointer',
                          border: '1px solid #15803d',
                          backgroundColor: '#16a34a',
                          color: '#ffffff',
                        }}
                      >
                        Sign In
                      </button>
                    ) : row.source === 'STAFF' ? (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleMarkStudents([row.studentId], 'ABSENT')}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: isPending ? 'not-allowed' : 'pointer',
                          border: '1px solid #fecaca',
                          backgroundColor: '#fef2f2',
                          color: '#991b1b',
                        }}
                      >
                        Mark Absent
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
          </>
        )}
      </div>
    </div>
  );
}
