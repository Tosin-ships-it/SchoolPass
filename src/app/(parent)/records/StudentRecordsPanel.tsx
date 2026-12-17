'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import type {
  RecordsDetailsResponse,
  StudentRecordDetails,
} from '@/app/api/records/details/handler';

function formatAttendanceDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatAttendanceTime(iso: string | null): string {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Africa/Lagos',
  });
}

function formatFeeDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatNaira(raw: string): string {
  const num = Number(raw);
  if (Number.isNaN(num)) return `₦${raw}`;
  return `₦${num.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const ATTENDANCE_PAGE_SIZE = 10;

type AttendanceStatusFilter = 'ALL' | 'PRESENT' | 'ABSENT' | 'UNRESOLVED';

export function StudentRecordsPanel() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [students, setStudents] = useState<StudentRecordDetails[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [attendanceScope, setAttendanceScope] = useState<'current' | 'all'>('current');
  const [attendanceSearch, setAttendanceSearch] = useState('');
  const [attendanceStatusFilter, setAttendanceStatusFilter] =
    useState<AttendanceStatusFilter>('ALL');
  const [attendancePage, setAttendancePage] = useState(1);

  const loadDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/records/details');
      const json: RecordsDetailsResponse = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Unable to load student records.');
      }
      const list = json.students ?? [];
      setStudents(list);
      if (list.length > 0) {
        setSelectedId((prev) =>
          list.some((s) => s.studentId === prev) ? prev : list[0].studentId
        );
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, []);

  if (loading) {
    return (
      <section
        aria-label="Loading student records"
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          borderRadius: '12px',
          padding: '28px 24px',
          textAlign: 'center',
          color: 'var(--color-roles-on-surface-variant)',
          fontSize: '13.5px',
        }}
      >
        Loading attendance and fee records...
      </section>
    );
  }

  if (error) {
    return (
      <section
        aria-label="Student records error"
        style={{
          backgroundColor: 'var(--color-roles-error-container)',
          color: 'var(--color-roles-on-error-container)',
          borderRadius: '12px',
          padding: '20px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <span style={{ fontSize: '13.5px', fontWeight: 600 }}>{error}</span>
        <button
          type="button"
          onClick={loadDetails}
          style={{
            padding: '7px 14px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: 'var(--color-roles-error)',
            color: '#ffffff',
            fontSize: '12.5px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Retry
        </button>
      </section>
    );
  }

  if (students.length === 0) {
    return null;
  }

  const current =
    students.find((s) => s.studentId === selectedId) ?? students[0];

  const scopedAttendance =
    attendanceScope === 'current'
      ? current.attendance.records.filter((r) => r.isCurrentTerm)
      : current.attendance.records;

  const trimmedSearch = attendanceSearch.trim().toLowerCase();
  const filteredAttendance = scopedAttendance.filter((row) => {
    if (attendanceStatusFilter !== 'ALL' && row.status !== attendanceStatusFilter) {
      return false;
    }
    if (!trimmedSearch) return true;
    const dateDisplay = formatAttendanceDate(row.date).toLowerCase();
    const isoDate = row.date.slice(0, 10).toLowerCase();
    const statusText =
      row.status === 'PRESENT'
        ? 'present'
        : row.status === 'UNRESOLVED'
        ? 'not recorded yet'
        : 'absent';
    const sourceText = row.sourceLabel.toLowerCase();
    return (
      dateDisplay.includes(trimmedSearch) ||
      isoDate.includes(trimmedSearch) ||
      statusText.includes(trimmedSearch) ||
      sourceText.includes(trimmedSearch)
    );
  });

  const totalAttendanceItems = filteredAttendance.length;
  const totalAttendancePages = Math.max(
    1,
    Math.ceil(totalAttendanceItems / ATTENDANCE_PAGE_SIZE)
  );
  const currentAttendancePage = Math.min(Math.max(1, attendancePage), totalAttendancePages);
  const attendanceStartIndex = (currentAttendancePage - 1) * ATTENDANCE_PAGE_SIZE;
  const visibleAttendance = filteredAttendance.slice(
    attendanceStartIndex,
    attendanceStartIndex + ATTENDANCE_PAGE_SIZE
  );
  const attendanceStartItem = totalAttendanceItems === 0 ? 0 : attendanceStartIndex + 1;
  const attendanceEndItem = attendanceStartIndex + visibleAttendance.length;

  const totalOutstandingNum = Number(current.fees.totalOutstanding);
  const arrearsNum = Number(current.fees.earlierTermsArrears);
  const currentTermFeeNum = Number(current.fees.currentTermBalance);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Multi-Child Selector */}
      {students.length > 1 && (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {students.map((child) => {
            const active = child.studentId === current.studentId;
            return (
              <button
                key={child.studentId}
                type="button"
                onClick={() => {
                  setSelectedId(child.studentId);
                  setAttendancePage(1);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 14px',
                  borderRadius: '999px',
                  border: active
                    ? '1.5px solid var(--color-roles-primary)'
                    : '1px solid var(--color-roles-outline-color)',
                  backgroundColor: active
                    ? 'rgba(8, 126, 139, 0.08)'
                    : 'var(--color-roles-surface)',
                  color: active
                    ? 'var(--color-roles-primary)'
                    : 'var(--color-roles-on-surface)',
                  fontSize: '13px',
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                }}
              >
                <span>{child.studentName}</span>
                <span style={{ fontSize: '11.5px', opacity: 0.75 }}>{child.className}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 1. Student Summary: Enrollment Status & Fee Balance */}
      <section
        aria-label="Student balance and enrollment summary"
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          boxShadow: 'var(--effect-soft-shadow)',
          borderRadius: '12px',
          padding: '20px 24px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '18px',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <h2
              style={{
                margin: 0,
                fontSize: '17px',
                fontWeight: 700,
                color: 'var(--color-roles-on-surface)',
              }}
            >
              {current.studentName}
            </h2>
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '2px 9px',
                borderRadius: '999px',
                backgroundColor: 'rgba(5, 150, 105, 0.1)',
                color: '#047857',
                border: '1px solid rgba(5, 150, 105, 0.2)',
              }}
            >
              Enrollment: {current.enrollmentStatus}
            </span>
          </div>
          <div style={{ fontSize: '13px', color: 'var(--color-roles-on-surface-variant)' }}>
            {current.className} &middot; Student No:{' '}
            <code style={{ fontWeight: 700, color: 'var(--color-roles-on-surface)' }}>
              {current.studentNumber}
            </code>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '12px 16px',
            borderRadius: '10px',
            backgroundColor: 'var(--color-roles-background)',
            border: '1px solid var(--color-roles-outline-variant)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 600,
                color: 'var(--color-roles-on-surface-variant)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Outstanding Balance
            </span>
            <span
              style={{
                fontSize: '20px',
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
                color:
                  !current.fees.isConfigured
                    ? 'var(--color-roles-on-surface-variant)'
                    : totalOutstandingNum > 0
                    ? 'var(--color-roles-error)'
                    : '#047857',
              }}
            >
              {current.fees.isConfigured
                ? formatNaira(current.fees.totalOutstanding)
                : 'Pending term setup'}
            </span>
            {current.fees.isConfigured && (arrearsNum > 0 || currentTermFeeNum > 0) && (
              <span style={{ fontSize: '11.5px', color: 'var(--color-roles-on-surface-variant)' }}>
                {arrearsNum > 0 ? `Earlier terms: ${formatNaira(current.fees.earlierTermsArrears)} · ` : ''}
                Current term: {formatNaira(current.fees.currentTermBalance)}
              </span>
            )}
          </div>

          <Link
            href="/pay"
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              backgroundColor: 'var(--color-roles-primary)',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: 700,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            Pay Fees
          </Link>
        </div>
      </section>

      {/* 2. Attendance History Section */}
      <section
        aria-labelledby="records-attendance-heading"
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          boxShadow: 'var(--effect-soft-shadow)',
          borderRadius: '12px',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid var(--color-roles-outline-variant)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <h2
              id="records-attendance-heading"
              style={{
                margin: 0,
                fontSize: '15.5px',
                fontWeight: 700,
                color: 'var(--color-roles-on-surface)',
              }}
            >
              Attendance &mdash; {current.attendance.periodLabel}
            </h2>
            <div
              style={{
                display: 'flex',
                gap: '10px',
                flexWrap: 'wrap',
                marginTop: '6px',
                fontSize: '12.5px',
                fontWeight: 600,
              }}
            >
              <span style={{ color: '#047857' }}>
                Present: {current.attendance.presentCount}{' '}
                {current.attendance.presentCount === 1 ? 'day' : 'days'}
              </span>
              <span style={{ color: 'var(--color-roles-on-surface-variant)' }}>&middot;</span>
              <span style={{ color: '#b91c1c' }}>
                Absent: {current.attendance.absentCount}{' '}
                {current.attendance.absentCount === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'inline-flex',
              padding: '3px',
              borderRadius: '8px',
              border: '1px solid var(--color-roles-outline-color)',
              backgroundColor: 'var(--color-roles-background)',
              gap: '3px',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setAttendanceScope('current');
                setAttendancePage(1);
              }}
              style={{
                padding: '5px 11px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor:
                  attendanceScope === 'current' ? 'var(--color-roles-primary)' : 'transparent',
                color:
                  attendanceScope === 'current'
                    ? '#ffffff'
                    : 'var(--color-roles-on-surface-variant)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Current Term
            </button>
            <button
              type="button"
              onClick={() => {
                setAttendanceScope('all');
                setAttendancePage(1);
              }}
              style={{
                padding: '5px 11px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor:
                  attendanceScope === 'all' ? 'var(--color-roles-primary)' : 'transparent',
                color:
                  attendanceScope === 'all'
                    ? '#ffffff'
                    : 'var(--color-roles-on-surface-variant)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              All History
            </button>
          </div>
        </div>

        {/* Search & Status Filter Toolbar */}
        <div
          style={{
            padding: '12px 22px',
            borderBottom: '1px solid var(--color-roles-outline-variant)',
            backgroundColor: 'var(--color-roles-background)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              flex: '1 1 220px',
              maxWidth: '320px',
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '10px',
                color: 'var(--color-roles-on-surface-variant)',
                pointerEvents: 'none',
              }}
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              value={attendanceSearch}
              onChange={(e) => {
                setAttendanceSearch(e.target.value);
                setAttendancePage(1);
              }}
              placeholder="Search date, day, or source..."
              aria-label="Search attendance records"
              style={{
                width: '100%',
                height: '34px',
                padding: '0 30px 0 30px',
                borderRadius: '8px',
                border: '1px solid var(--color-roles-outline-color)',
                backgroundColor: 'var(--color-roles-surface)',
                color: 'var(--color-roles-on-surface)',
                fontSize: '12.5px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
            {attendanceSearch && (
              <button
                type="button"
                aria-label="Clear attendance search"
                onClick={() => {
                  setAttendanceSearch('');
                  setAttendancePage(1);
                }}
                style={{
                  position: 'absolute',
                  right: '8px',
                  background: 'none',
                  border: 'none',
                  color: 'var(--color-roles-on-surface-variant)',
                  cursor: 'pointer',
                  fontSize: '14px',
                  lineHeight: 1,
                  padding: '2px',
                }}
              >
                &times;
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {(
              [
                { value: 'ALL', label: 'All' },
                { value: 'PRESENT', label: 'Present' },
                { value: 'ABSENT', label: 'Absent' },
                { value: 'UNRESOLVED', label: 'Not recorded yet' },
              ] as const
            ).map((opt) => {
              const active = attendanceStatusFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setAttendanceStatusFilter(opt.value);
                    setAttendancePage(1);
                  }}
                  style={{
                    padding: '5px 10px',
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
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {visibleAttendance.length === 0 ? (
          <div
            style={{
              padding: '24px',
              textAlign: 'center',
              color: 'var(--color-roles-on-surface-variant)',
              fontSize: '13px',
            }}
          >
            {scopedAttendance.length === 0
              ? 'No attendance records recorded yet for this period.'
              : 'No attendance records match your search or filter.'}
          </div>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr
                  style={{
                    backgroundColor: 'var(--color-roles-background)',
                    borderBottom: '1px solid var(--color-roles-outline-variant)',
                    textAlign: 'left',
                    color: 'var(--color-roles-on-surface-variant)',
                    fontSize: '11.5px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                  }}
                >
                  <th style={{ padding: '10px 18px', fontWeight: 600 }}>Date</th>
                  <th style={{ padding: '10px 18px', fontWeight: 600 }}>Status</th>
                  <th style={{ padding: '10px 18px', fontWeight: 600 }}>Time</th>
                  <th style={{ padding: '10px 18px', fontWeight: 600 }}>Source</th>
                </tr>
              </thead>
              <tbody>
                {visibleAttendance.map((row) => {
                  const isPresent = row.status === 'PRESENT';
                  const isUnresolved = row.status === 'UNRESOLVED';
                  const statusLabel = isPresent
                    ? 'Present'
                    : isUnresolved
                    ? 'Not recorded yet'
                    : 'Absent';
                  return (
                    <tr
                      key={row.id}
                      style={{ borderBottom: '1px solid var(--color-roles-outline-variant)' }}
                    >
                      <td style={{ padding: '11px 18px', whiteSpace: 'nowrap' }}>
                        {formatAttendanceDate(row.date)}
                      </td>
                      <td style={{ padding: '11px 18px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            minWidth: '72px',
                            padding: '2px 9px',
                            borderRadius: '999px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            backgroundColor: isPresent
                              ? 'rgba(5, 150, 105, 0.1)'
                              : isUnresolved
                              ? 'var(--color-roles-background)'
                              : 'rgba(220, 38, 38, 0.1)',
                            color: isPresent
                              ? '#047857'
                              : isUnresolved
                              ? 'var(--color-roles-on-surface-variant)'
                              : '#b91c1c',
                            border: isUnresolved
                              ? '1px solid var(--color-roles-outline-variant)'
                              : 'none',
                          }}
                        >
                          {statusLabel}
                        </span>
                      </td>
                      <td style={{ padding: '11px 18px', whiteSpace: 'nowrap' }}>
                        {formatAttendanceTime(row.time)}
                      </td>
                      <td style={{ padding: '11px 18px', color: 'var(--color-roles-on-surface-variant)' }}>
                        {row.sourceLabel}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalAttendanceItems > ATTENDANCE_PAGE_SIZE && (
            <nav
              aria-label="Attendance pagination"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 22px',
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
                Showing {attendanceStartItem}&ndash;{attendanceEndItem} of {totalAttendanceItems}
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  aria-label="Previous attendance page"
                  title="Previous page"
                  disabled={currentAttendancePage <= 1}
                  onClick={() => setAttendancePage((p) => Math.max(1, p - 1))}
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
                    cursor: currentAttendancePage <= 1 ? 'not-allowed' : 'pointer',
                    opacity: currentAttendancePage <= 1 ? 0.45 : 1,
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
                  Page {currentAttendancePage} of {totalAttendancePages}
                </span>

                <button
                  type="button"
                  aria-label="Next attendance page"
                  title="Next page"
                  disabled={currentAttendancePage >= totalAttendancePages}
                  onClick={() =>
                    setAttendancePage((p) => Math.min(totalAttendancePages, p + 1))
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
                      currentAttendancePage >= totalAttendancePages
                        ? 'not-allowed'
                        : 'pointer',
                    opacity: currentAttendancePage >= totalAttendancePages ? 0.45 : 1,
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

      {/* 3. Fee & Payment History Section */}
      <section
        aria-labelledby="records-fees-heading"
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          boxShadow: 'var(--effect-soft-shadow)',
          borderRadius: '12px',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid var(--color-roles-outline-variant)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div>
            <h2
              id="records-fees-heading"
              style={{
                margin: 0,
                fontSize: '15.5px',
                fontWeight: 700,
                color: 'var(--color-roles-on-surface)',
              }}
            >
              Fee &amp; Payment History
            </h2>
            <p
              style={{
                margin: '2px 0 0',
                fontSize: '12px',
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              Started-term fee charges, school-recorded payments, and verified online payments.
            </p>
          </div>
        </div>

        {current.fees.history.length === 0 ? (
          <div
            style={{
              padding: '24px',
              textAlign: 'center',
              color: 'var(--color-roles-on-surface-variant)',
              fontSize: '13px',
            }}
          >
            No fee or payment records available yet.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr
                  style={{
                    backgroundColor: 'var(--color-roles-background)',
                    borderBottom: '1px solid var(--color-roles-outline-variant)',
                    textAlign: 'left',
                    color: 'var(--color-roles-on-surface-variant)',
                    fontSize: '11.5px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                  }}
                >
                  <th style={{ padding: '10px 18px', fontWeight: 600 }}>Date</th>
                  <th style={{ padding: '10px 18px', fontWeight: 600 }}>Term</th>
                  <th style={{ padding: '10px 18px', fontWeight: 600 }}>Details</th>
                  <th style={{ padding: '10px 18px', textAlign: 'right', fontWeight: 600 }}>
                    Amount
                  </th>
                  <th style={{ padding: '10px 18px', textAlign: 'center', fontWeight: 600 }}>
                    Receipt
                  </th>
                </tr>
              </thead>
              <tbody>
                {current.fees.history.map((item) => (
                  <tr
                    key={item.id}
                    style={{ borderBottom: '1px solid var(--color-roles-outline-variant)' }}
                  >
                    <td style={{ padding: '11px 18px', whiteSpace: 'nowrap' }}>
                      {formatFeeDate(item.date)}
                    </td>
                    <td style={{ padding: '11px 18px', whiteSpace: 'nowrap' }}>
                      {item.termLabel}
                    </td>
                    <td style={{ padding: '11px 18px' }}>{item.description}</td>
                    <td
                      style={{
                        padding: '11px 18px',
                        textAlign: 'right',
                        fontWeight: 700,
                        fontVariantNumeric: 'tabular-nums',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.amount}
                    </td>
                    <td style={{ padding: '11px 18px', textAlign: 'center' }}>
                      {item.reference ? (
                        <Link
                          href={`/pay/receipt/${encodeURIComponent(item.reference)}`}
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            color: 'var(--color-roles-primary)',
                            textDecoration: 'none',
                          }}
                        >
                          Receipt &rarr;
                        </Link>
                      ) : (
                        <span style={{ color: 'var(--color-roles-on-surface-variant)' }}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
