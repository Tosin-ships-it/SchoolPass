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

type StatusFilter = 'ALL' | 'UNRESOLVED' | 'PRESENT' | 'ABSENT';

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

      const label = status === 'PRESENT' ? 'Present' : 'Absent';
      const count = res.updatedCount ?? studentIds.length;
      setFeedback({
        type: 'success',
        text: `Marked ${count} student${count === 1 ? '' : 's'} as ${label}.`,
      });
    });
  };

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sheet.rows.filter((row: AttendanceSheetRow) => {
      if (statusFilter === 'UNRESOLVED' && row.status !== null) return false;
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

  const unresolvedFilteredIds = useMemo(
    () => filteredRows.filter((r) => r.status === null).map((r) => r.studentId),
    [filteredRows]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Summary Counters */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '12px',
        }}
      >
        <div
          style={{
            padding: '14px 16px',
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-color)',
            borderRadius: '8px',
            boxShadow: 'var(--effect-soft-shadow)',
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-roles-on-surface-variant)' }}>
            Total Students
          </div>
          <div style={{ fontSize: '20px', fontWeight: 700, marginTop: '4px' }}>
            {sheet.counts.total}
          </div>
        </div>

        <div
          style={{
            padding: '14px 16px',
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-color)',
            borderRadius: '8px',
            boxShadow: 'var(--effect-soft-shadow)',
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#166534' }}>
            Present
          </div>
          <div style={{ fontSize: '20px', fontWeight: 700, color: '#166534', marginTop: '4px' }}>
            {sheet.counts.present}
          </div>
        </div>

        <div
          style={{
            padding: '14px 16px',
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-color)',
            borderRadius: '8px',
            boxShadow: 'var(--effect-soft-shadow)',
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#b91c1c' }}>
            Absent
          </div>
          <div style={{ fontSize: '20px', fontWeight: 700, color: '#b91c1c', marginTop: '4px' }}>
            {sheet.counts.absent}
          </div>
        </div>

        <div
          style={{
            padding: '14px 16px',
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-color)',
            borderRadius: '8px',
            boxShadow: 'var(--effect-soft-shadow)',
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#b45309' }}>
            Not Recorded Yet
          </div>
          <div style={{ fontSize: '20px', fontWeight: 700, color: '#b45309', marginTop: '4px' }}>
            {sheet.counts.unresolved}
          </div>
        </div>
      </div>

      {/* Controls Card */}
      <div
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
                { key: 'ALL', label: `All (${sheet.counts.total})` },
                { key: 'UNRESOLVED', label: `Not recorded yet (${sheet.counts.unresolved})` },
                { key: 'PRESENT', label: `Present (${sheet.counts.present})` },
                { key: 'ABSENT', label: `Absent (${sheet.counts.absent})` },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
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
                  {tab.label}
                </button>
              );
            })}
          </div>

          {unresolvedFilteredIds.length > 0 && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleMarkStudents(unresolvedFilteredIds, 'PRESENT')}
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
                Mark {unresolvedFilteredIds.length} Unresolved Present
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleMarkStudents(unresolvedFilteredIds, 'ABSENT')}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 600,
                  border: '1px solid #fecaca',
                  backgroundColor: '#fef2f2',
                  color: '#991b1b',
                  cursor: isPending ? 'not-allowed' : 'pointer',
                }}
              >
                Mark {unresolvedFilteredIds.length} Unresolved Absent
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

      {/* Attendance Roll-Call Table */}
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
              Daily Roll Call &middot; {sheet.formattedDate}
            </h2>
            <p
              style={{
                margin: '2px 0 0',
                fontSize: '12px',
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              Staff-recorded attendance is the official source of truth and is never overwritten by parent arrival confirmations.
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
          <div style={{ overflowX: 'auto' }}>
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
                  <th style={{ padding: '10px 16px', textAlign: 'right' }}>Record Attendance</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => {
                  const isPresent = row.status === 'PRESENT';
                  const isAbsent = row.status === 'ABSENT';
                  const isUnresolved = row.status === null;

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
                          {isUnresolved ? (
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '2px 8px',
                                borderRadius: '12px',
                                fontSize: '11px',
                                fontWeight: 600,
                                backgroundColor: '#fffbeb',
                                color: '#b45309',
                                border: '1px solid #fde68a',
                              }}
                            >
                              Not recorded yet
                            </span>
                          ) : (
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
                          )}

                          {row.source === 'STAFF' && (
                            <span style={{ fontSize: '11px', color: 'var(--color-roles-on-surface-variant)' }}>
                              Source: Staff{row.recordedByStaffName ? ` (${row.recordedByStaffName})` : ''}
                            </span>
                          )}

                          {row.source === 'PARENT_CONFIRMATION' && (
                            <span style={{ fontSize: '11px', color: '#0369a1' }}>
                              Source: Parent arrival confirmation
                            </span>
                          )}

                          {row.parentConfirmedTime && (
                            <span style={{ fontSize: '11px', color: '#047857', fontWeight: 600 }}>
                              ✓ Parent confirmed at {row.parentConfirmedTime}
                            </span>
                          )}
                        </div>
                      </td>

                      <td style={{ padding: '12px 16px', textAlign: 'right', verticalAlign: 'middle' }}>
                        <div style={{ display: 'inline-flex', gap: '8px' }}>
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
                              border:
                                isPresent && row.source === 'STAFF'
                                  ? '1px solid #15803d'
                                  : '1px solid #bbf7d0',
                              backgroundColor:
                                isPresent && row.source === 'STAFF' ? '#16a34a' : '#f0fdf4',
                              color:
                                isPresent && row.source === 'STAFF' ? '#ffffff' : '#166534',
                            }}
                          >
                            Present
                          </button>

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
                              border:
                                isAbsent && row.source === 'STAFF'
                                  ? '1px solid #b91c1c'
                                  : '1px solid #fecaca',
                              backgroundColor:
                                isAbsent && row.source === 'STAFF' ? '#dc2626' : '#fef2f2',
                              color:
                                isAbsent && row.source === 'STAFF' ? '#ffffff' : '#991b1b',
                            }}
                          >
                            Absent
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
