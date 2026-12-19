'use client';

import React, { useState, useTransition } from 'react';
import type { AcademicCalendarSetting, AcademicTermConfig } from '@/lib/attendance/calendar';
import {
  saveAcademicCalendarAction,
  saveOperationalSettingsAction,
  type OperationalSettingsConfig,
  type SchoolHolidayEntry,
  type WeekdayCode,
} from './actions';

const WEEKDAY_OPTIONS: { code: WeekdayCode; label: string }[] = [
  { code: 'MON', label: 'Mon' },
  { code: 'TUE', label: 'Tue' },
  { code: 'WED', label: 'Wed' },
  { code: 'THU', label: 'Thu' },
  { code: 'FRI', label: 'Fri' },
  { code: 'SAT', label: 'Sat' },
  { code: 'SUN', label: 'Sun' },
];

interface SettingsManagerProps {
  initialCalendar: AcademicCalendarSetting;
  initialOperationalSettings: OperationalSettingsConfig;
}

export function SettingsManager({
  initialCalendar,
  initialOperationalSettings,
}: SettingsManagerProps) {
  const [calendar, setCalendar] = useState<AcademicCalendarSetting>(initialCalendar);
  const [operational, setOperational] = useState<OperationalSettingsConfig>(
    initialOperationalSettings
  );
  const [holidayLabel, setHolidayLabel] = useState('');
  const [holidayStartDate, setHolidayStartDate] = useState('');
  const [holidayEndDate, setHolidayEndDate] = useState('');
  const [editingHolidayId, setEditingHolidayId] = useState<string | null>(null);
  const [operationalErrors, setOperationalErrors] = useState<string[]>([]);
  const [operationalSuccess, setOperationalSuccess] = useState<string | null>(null);
  const [isSavingOperational, startOperationalTransition] = useTransition();
  const [errors, setErrors] = useState<string[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSessionChange = (newSession: string) => {
    const trimmed = newSession.trim();
    setCalendar((prev) => ({
      ...prev,
      sessionYear: trimmed,
      // Update term prefixes to match session year if in format YYYY/YYYY
      terms: prev.terms.map((term, index) => ({
        ...term,
        termId: `${trimmed}-T${index + 1}`,
      })),
      currentTermId: prev.currentTermId?.includes('-')
        ? `${trimmed}-${prev.currentTermId.split('-')[1]}`
        : `${trimmed}-T1`,
    }));
  };

  const handleTermDateChange = (
    index: number,
    field: 'startDate' | 'endDate',
    value: string
  ) => {
    setCalendar((prev) => {
      const updatedTerms = [...prev.terms];
      updatedTerms[index] = {
        ...updatedTerms[index],
        [field]: value.trim() === '' ? null : value.trim(),
      };
      return {
        ...prev,
        terms: updatedTerms,
      };
    });
  };

  const handleActiveTermSelect = (termId: string) => {
    setCalendar((prev) => ({
      ...prev,
      currentTermId: termId,
    }));
  };

  const handleSave = () => {
    setErrors([]);
    setSuccessMessage(null);

    startTransition(async () => {
      const res = await saveAcademicCalendarAction(calendar);
      if (!res.success) {
        setErrors(res.errors || ['Failed to save calendar settings.']);
      } else {
        setSuccessMessage('Academic calendar settings updated successfully.');
        const current = calendar.terms.find((t) => t.termId === calendar.currentTermId);
        const hasCurrentDates = Boolean(
          current &&
          current.startDate &&
          current.endDate &&
          current.startDate.trim() !== '' &&
          current.endDate.trim() !== '' &&
          !Number.isNaN(new Date(current.startDate).getTime()) &&
          !Number.isNaN(new Date(current.endDate).getTime()) &&
          new Date(current.startDate).getTime() < new Date(current.endDate).getTime()
        );
        const hasAllDates = calendar.terms.every(
          (t) => t.startDate && t.endDate && t.startDate.trim() !== '' && t.endDate.trim() !== ''
        );
        setCalendar((prev) => ({
          ...prev,
          isConfigured: hasAllDates,
          isCurrentTermConfigured: hasCurrentDates,
        }));
      }
    });
  };

  const currentTerm = calendar.terms.find((t) => t.termId === calendar.currentTermId);
  const isCurrentTermConfigured = Boolean(
    currentTerm &&
    currentTerm.startDate &&
    currentTerm.endDate &&
    currentTerm.startDate.trim() !== '' &&
    currentTerm.endDate.trim() !== '' &&
    !Number.isNaN(new Date(currentTerm.startDate).getTime()) &&
    !Number.isNaN(new Date(currentTerm.endDate).getTime()) &&
    new Date(currentTerm.startDate).getTime() < new Date(currentTerm.endDate).getTime()
  );

  const isFullyConfigured = calendar.terms.every(
    (t) => t.startDate && t.endDate && t.startDate.trim() !== '' && t.endDate.trim() !== ''
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Configuration Status Card */}
      <div
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          boxShadow: 'var(--effect-soft-shadow)',
          borderRadius: '8px',
          padding: '20px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2
              style={{
                fontFamily: 'var(--typography-title-medium-fontfamily)',
                fontSize: '18px',
                fontWeight: 700,
                color: 'var(--color-roles-on-surface)',
                margin: '0 0 4px 0',
              }}
            >
              Academic Calendar Status
            </h2>
            <p
              style={{
                fontSize: '13px',
                color: 'var(--color-roles-on-surface-variant)',
                margin: 0,
              }}
            >
              Academic Session: <strong>{calendar.sessionYear}</strong> &bull; Current Active Term:{' '}
              <strong>
                {calendar.terms.find((t) => t.termId === calendar.currentTermId)?.name ||
                  calendar.currentTermId ||
                  'None'}
              </strong>
            </p>
          </div>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '6px 14px',
              borderRadius: '20px',
              fontSize: '13px',
              fontWeight: 600,
              backgroundColor: isCurrentTermConfigured
                ? 'var(--color-semantic-success-container, #e6f4ea)'
                : 'var(--color-semantic-warning-container, #fef7e0)',
              color: isCurrentTermConfigured
                ? 'var(--color-semantic-success, #137333)'
                : 'var(--color-semantic-warning, #b06000)',
              border: `1px solid ${
                isCurrentTermConfigured ? 'rgba(19, 115, 51, 0.3)' : 'rgba(176, 96, 0, 0.3)'
              }`,
            }}
          >
            {isCurrentTermConfigured
              ? isFullyConfigured
                ? '✓ All Term Dates Configured & Ready'
                : '✓ Current Term Active & Ready for Financial Transactions'
              : '⚠ Current Term Dates Incomplete (Financial Entries Paused)'}
          </span>
        </div>

        {!isCurrentTermConfigured ? (
          <div
            style={{
              fontSize: '13px',
              color: 'var(--color-roles-on-surface-variant)',
              backgroundColor: 'var(--color-roles-background)',
              padding: '12px 16px',
              borderRadius: '6px',
              lineHeight: 1.5,
              borderLeft: '4px solid var(--color-semantic-warning, #b06000)',
            }}
          >
            <strong>Note:</strong> The academic session and current term are saved. Financial
            entries (fee assignments, offline payments, adjustments, online payments) remain
            paused until valid start and end dates are entered for the current term. You can
            still create and manage fee templates.
          </div>
        ) : !isFullyConfigured ? (
          <div
            style={{
              fontSize: '13px',
              color: 'var(--color-roles-on-surface-variant)',
              backgroundColor: 'var(--color-roles-background)',
              padding: '12px 16px',
              borderRadius: '6px',
              lineHeight: 1.5,
              borderLeft: '4px solid var(--color-semantic-success, #137333)',
            }}
          >
            <strong>Note:</strong> Current term dates are configured and financial transactions
            are enabled. Future term dates (Second Term, Third Term) may remain blank until
            approved by the school administration.
          </div>
        ) : null}
      </div>

      {/* Success Banner */}
      {successMessage && (
        <div
          role="status"
          style={{
            backgroundColor: 'var(--color-semantic-success-container, #e6f4ea)',
            color: 'var(--color-semantic-success, #137333)',
            padding: '12px 16px',
            borderRadius: '6px',
            fontSize: '14px',
            fontWeight: 600,
            border: '1px solid rgba(19, 115, 51, 0.3)',
          }}
        >
          {successMessage}
        </div>
      )}

      {/* Error Banner */}
      {errors.length > 0 && (
        <div
          role="alert"
          style={{
            backgroundColor: 'var(--color-semantic-error-container, #fce8e6)',
            color: 'var(--color-roles-error, #c5221f)',
            padding: '14px 18px',
            borderRadius: '6px',
            fontSize: '14px',
            border: '1px solid rgba(197, 34, 31, 0.3)',
          }}
        >
          <strong style={{ display: 'block', marginBottom: '6px' }}>
            Please correct the following errors:
          </strong>
          <ul style={{ margin: 0, paddingLeft: '20px' }}>
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Calendar Form Card */}
      <div
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          boxShadow: 'var(--effect-soft-shadow)',
          borderRadius: '8px',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        <div>
          <h2
            style={{
              fontFamily: 'var(--typography-title-medium-fontfamily)',
              fontSize: '18px',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface)',
              margin: '0 0 6px 0',
            }}
          >
            Academic Session &amp; Terms
          </h2>
          <p
            style={{
              fontSize: '13px',
              color: 'var(--color-roles-on-surface-variant)',
              margin: 0,
            }}
          >
            SchoolPass mandates three terms per session (First Term, Second Term, Third Term).
          </p>
        </div>

        {/* Academic Session Input */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: '320px' }}>
          <label
            htmlFor="academic-session-input"
            style={{
              fontSize: '14px',
              fontWeight: 600,
              color: 'var(--color-roles-on-surface)',
            }}
          >
            Academic Session Year
          </label>
          <input
            id="academic-session-input"
            type="text"
            value={calendar.sessionYear}
            onChange={(e) => handleSessionChange(e.target.value)}
            placeholder="e.g. 2026/2027"
            style={{
              padding: '10px 14px',
              borderRadius: '6px',
              border: '1px solid var(--color-roles-outline-color)',
              fontSize: '14px',
              backgroundColor: 'var(--color-roles-surface)',
              color: 'var(--color-roles-on-surface)',
            }}
          />
          <span style={{ fontSize: '12px', color: 'var(--color-roles-on-surface-variant)' }}>
            Format: YYYY/YYYY (e.g. 2026/2027)
          </span>
        </div>

        {/* Terms Configuration */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <span
            style={{
              fontSize: '14px',
              fontWeight: 600,
              color: 'var(--color-roles-on-surface)',
            }}
          >
            Term Dates &amp; Active Term Selection
          </span>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '16px',
            }}
          >
            {calendar.terms.map((term: AcademicTermConfig, index: number) => {
              const isCurrent = calendar.currentTermId === term.termId;

              return (
                <div
                  key={term.termId}
                  style={{
                    padding: '18px',
                    borderRadius: '8px',
                    border: `2px solid ${
                      isCurrent
                        ? 'var(--color-roles-primary)'
                        : 'var(--color-roles-outline-variant)'
                    }`,
                    backgroundColor: isCurrent
                      ? 'rgba(var(--color-roles-primary-rgb, 15, 76, 129), 0.03)'
                      : 'var(--color-roles-background)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                    position: 'relative',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3
                        style={{
                          margin: 0,
                          fontSize: '16px',
                          fontWeight: 700,
                          color: 'var(--color-roles-on-surface)',
                        }}
                      >
                        {term.name}
                      </h3>
                      <span
                        style={{
                          fontSize: '12px',
                          color: 'var(--color-roles-on-surface-variant)',
                        }}
                      >
                        Identifier: <code>{term.termId}</code>
                      </span>
                    </div>

                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: 600,
                        color: isCurrent
                          ? 'var(--color-roles-primary)'
                          : 'var(--color-roles-on-surface-variant)',
                      }}
                    >
                      <input
                        type="radio"
                        name="activeTermSelector"
                        checked={isCurrent}
                        onChange={() => handleActiveTermSelect(term.termId)}
                        style={{ cursor: 'pointer' }}
                      />
                      {isCurrent ? 'Active Term' : 'Set as Active'}
                    </label>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <label
                        htmlFor={`start-date-${term.termId}`}
                        style={{
                          fontSize: '12px',
                          fontWeight: 600,
                          color: 'var(--color-roles-on-surface)',
                        }}
                      >
                        Start Date
                      </label>
                      <input
                        id={`start-date-${term.termId}`}
                        type="date"
                        value={term.startDate || ''}
                        onChange={(e) => handleTermDateChange(index, 'startDate', e.target.value)}
                        style={{
                          padding: '8px 12px',
                          borderRadius: '6px',
                          border: '1px solid var(--color-roles-outline-color)',
                          fontSize: '13px',
                          backgroundColor: 'var(--color-roles-surface)',
                          color: 'var(--color-roles-on-surface)',
                        }}
                      />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <label
                        htmlFor={`end-date-${term.termId}`}
                        style={{
                          fontSize: '12px',
                          fontWeight: 600,
                          color: 'var(--color-roles-on-surface)',
                        }}
                      >
                        End Date
                      </label>
                      <input
                        id={`end-date-${term.termId}`}
                        type="date"
                        value={term.endDate || ''}
                        onChange={(e) => handleTermDateChange(index, 'endDate', e.target.value)}
                        style={{
                          padding: '8px 12px',
                          borderRadius: '6px',
                          border: '1px solid var(--color-roles-outline-color)',
                          fontSize: '13px',
                          backgroundColor: 'var(--color-roles-surface)',
                          color: 'var(--color-roles-on-surface)',
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ fontSize: '11px', color: 'var(--color-roles-on-surface-variant)' }}>
                    {term.startDate && term.endDate
                      ? `Configured: ${term.startDate} to ${term.endDate}`
                      : 'Dates not configured (Official calendar pending)'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Button */}
        <div style={{ display: 'flex', justifyContent: 'flex-start', paddingTop: '8px' }}>
          <button
            type="button"
            onClick={handleSave}
            disabled={isPending}
            style={{
              padding: '12px 28px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: isPending
                ? 'var(--color-roles-outline-color)'
                : 'var(--color-roles-primary)',
              color: 'var(--color-roles-on-primary)',
              fontSize: '14px',
              fontWeight: 700,
              cursor: isPending ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {isPending ? 'Saving Calendar...' : 'Save Calendar Configuration'}
          </button>
        </div>
      </div>

      {/* ================================================================
          SECTION 3: FRONT DESK WHATSAPP & OPERATIONAL SETTINGS
          ================================================================ */}
      <div
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          boxShadow: 'var(--effect-soft-shadow)',
          borderRadius: '10px',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        <div>
          <h2
            style={{
              fontFamily: 'var(--typography-title-large-fontfamily)',
              fontSize: '18px',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface)',
              margin: '0 0 6px 0',
            }}
          >
            Contact &amp; Operational Settings
          </h2>
          <p
            style={{
              fontSize: '13.5px',
              color: 'var(--color-roles-on-surface-variant)',
              margin: 0,
            }}
          >
            Manage public support and Front Desk contact channels, gate arrival schedules, operating days, holidays, and AI usage limits.
          </p>
        </div>

        {operationalErrors.length > 0 && (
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
            {operationalErrors.map((err, i) => (
              <div key={i}>{err}</div>
            ))}
          </div>
        )}

        {operationalSuccess && (
          <div
            role="status"
            style={{
              padding: '12px 16px',
              borderRadius: '8px',
              backgroundColor: 'rgba(5, 150, 105, 0.1)',
              color: '#047857',
              border: '1px solid rgba(5, 150, 105, 0.25)',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            {operationalSuccess}
          </div>
        )}

        {/* Row 1: Separate Contact Channels */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '16px',
          }}
        >
          {/* General School Support */}
          <div
            style={{
              padding: '18px 20px',
              borderRadius: '10px',
              border: '1px solid var(--color-roles-outline-variant)',
              backgroundColor: 'var(--color-roles-background)',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-roles-on-surface)' }}>
                General School Support
              </span>
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: 600,
                  color: 'var(--color-roles-primary)',
                  backgroundColor: 'var(--color-roles-primary-container)',
                  padding: '2px 8px',
                  borderRadius: '999px',
                }}
              >
                Public website &amp; help
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="support-email" style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-roles-on-surface-variant)' }}>
                Support Email Address
              </label>
              <input
                id="support-email"
                type="email"
                value={operational.supportEmail}
                onChange={(e) =>
                  setOperational((prev) => ({ ...prev, supportEmail: e.target.value }))
                }
                placeholder="schoolpass511@gmail.com"
                style={{
                  height: '40px',
                  padding: '0 12px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-surface)',
                  fontSize: '13.5px',
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="support-whatsapp" style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-roles-on-surface-variant)' }}>
                Support WhatsApp Number
              </label>
              <input
                id="support-whatsapp"
                type="tel"
                value={operational.supportWhatsapp}
                onChange={(e) =>
                  setOperational((prev) => ({ ...prev, supportWhatsapp: e.target.value }))
                }
                placeholder="+2348012345678"
                style={{
                  height: '40px',
                  padding: '0 12px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-surface)',
                  fontSize: '13.5px',
                }}
              />
            </div>
          </div>

          {/* Front Desk */}
          <div
            style={{
              padding: '18px 20px',
              borderRadius: '10px',
              border: '1px solid var(--color-roles-outline-variant)',
              backgroundColor: 'var(--color-roles-background)',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-roles-on-surface)' }}>
                Front Desk Officer
              </span>
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: 600,
                  color: 'var(--color-roles-on-surface-variant)',
                  backgroundColor: 'var(--color-roles-surface-variant)',
                  padding: '2px 8px',
                  borderRadius: '999px',
                }}
              >
                Parent Office &amp; escalations
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="front-desk-email" style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-roles-on-surface-variant)' }}>
                Front Desk Email Address
              </label>
              <input
                id="front-desk-email"
                type="email"
                value={operational.frontDeskEmail}
                onChange={(e) =>
                  setOperational((prev) => ({ ...prev, frontDeskEmail: e.target.value }))
                }
                placeholder="frontdesk@school.ng"
                style={{
                  height: '40px',
                  padding: '0 12px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-surface)',
                  fontSize: '13.5px',
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="front-desk-whatsapp" style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-roles-on-surface-variant)' }}>
                Front Desk WhatsApp Number
              </label>
              <input
                id="front-desk-whatsapp"
                type="tel"
                value={operational.frontDeskWhatsapp}
                onChange={(e) =>
                  setOperational((prev) => ({ ...prev, frontDeskWhatsapp: e.target.value }))
                }
                placeholder="+2348012345678"
                style={{
                  height: '40px',
                  padding: '0 12px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-surface)',
                  fontSize: '13.5px',
                }}
              />
            </div>
          </div>
        </div>

        {/* Row 2: Gate Arrival Schedule & AI Usage Limits */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '16px',
          }}
        >
          {/* Gate Arrival Schedule */}
          <div
            style={{
              padding: '18px 20px',
              borderRadius: '10px',
              border: '1px solid var(--color-roles-outline-variant)',
              backgroundColor: 'var(--color-roles-background)',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-roles-on-surface)' }}>
              Gate Arrival Schedule
            </span>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label htmlFor="arrival-window-start" style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-roles-on-surface-variant)' }}>
                  Window Start
                </label>
                <input
                  id="arrival-window-start"
                  type="time"
                  value={operational.arrivalWindowStart}
                  onChange={(e) =>
                    setOperational((prev) => ({ ...prev, arrivalWindowStart: e.target.value }))
                  }
                  style={{
                    height: '40px',
                    padding: '0 12px',
                    borderRadius: '6px',
                    border: '1px solid var(--color-roles-outline-color)',
                    backgroundColor: 'var(--color-roles-surface)',
                    fontSize: '13.5px',
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label htmlFor="arrival-window-end" style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-roles-on-surface-variant)' }}>
                  Window End
                </label>
                <input
                  id="arrival-window-end"
                  type="time"
                  value={operational.arrivalWindowEnd}
                  onChange={(e) =>
                    setOperational((prev) => ({ ...prev, arrivalWindowEnd: e.target.value }))
                  }
                  style={{
                    height: '40px',
                    padding: '0 12px',
                    borderRadius: '6px',
                    border: '1px solid var(--color-roles-outline-color)',
                    backgroundColor: 'var(--color-roles-surface)',
                    fontSize: '13.5px',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-roles-on-surface-variant)' }}>
                Operating School Days
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {WEEKDAY_OPTIONS.map((day) => {
                  const checked = operational.operatingDays.includes(day.code);
                  return (
                    <label
                      key={day.code}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '6px 10px',
                        borderRadius: '6px',
                        border: checked
                          ? '1px solid var(--color-roles-primary)'
                          : '1px solid var(--color-roles-outline-color)',
                        backgroundColor: checked
                          ? 'var(--color-roles-primary-container)'
                          : 'var(--color-roles-surface)',
                        color: checked
                          ? 'var(--color-roles-primary)'
                          : 'var(--color-roles-on-surface-variant)',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          setOperational((prev) => {
                            const exists = prev.operatingDays.includes(day.code);
                            const nextDays = exists
                              ? prev.operatingDays.filter((d) => d !== day.code)
                              : [...prev.operatingDays, day.code];
                            return { ...prev, operatingDays: nextDays };
                          });
                        }}
                      />
                      {day.label}
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Ask the School AI Limits */}
          <div
            style={{
              padding: '18px 20px',
              borderRadius: '10px',
              border: '1px solid var(--color-roles-outline-variant)',
              backgroundColor: 'var(--color-roles-background)',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-roles-on-surface)' }}>
              Ask the School AI Limits
            </span>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="daily-ai-limit" style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-roles-on-surface-variant)' }}>
                Daily Questions per Parent
              </label>
              <input
                id="daily-ai-limit"
                type="number"
                min={1}
                max={200}
                value={operational.dailyAiQuestionLimit}
                onChange={(e) =>
                  setOperational((prev) => ({
                    ...prev,
                    dailyAiQuestionLimit: Number(e.target.value) || 20,
                  }))
                }
                style={{
                  height: '40px',
                  padding: '0 12px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-surface)',
                  fontSize: '13.5px',
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="global-ai-cap" style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-roles-on-surface-variant)' }}>
                Global Daily AI Cap
              </label>
              <input
                id="global-ai-cap"
                type="number"
                min={0}
                max={100000}
                value={operational.globalAiDailyCap}
                onChange={(e) => {
                  const parsed = Number(e.target.value);
                  setOperational((prev) => ({
                    ...prev,
                    globalAiDailyCap: Number.isNaN(parsed) ? 0 : Math.max(0, parsed),
                  }));
                }}
                style={{
                  height: '40px',
                  padding: '0 12px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-surface)',
                  fontSize: '13.5px',
                }}
              />
              <span style={{ fontSize: '12px', color: 'var(--color-roles-on-surface-variant)' }}>
                Shared daily cap across all parents. Set to 0 to temporarily disable Ask the School.
              </span>
            </div>
          </div>
        </div>

        {/* Row 3: School Holidays & Non-School Days */}
        <div
          style={{
            padding: '18px 20px',
            borderRadius: '10px',
            border: '1px solid var(--color-roles-outline-variant)',
            backgroundColor: 'var(--color-roles-background)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-roles-on-surface)' }}>
            School Holidays &amp; Non-School Dates
          </span>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '10px',
              alignItems: 'end',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label htmlFor="holiday-label" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-roles-on-surface-variant)' }}>
                Holiday Name
              </label>
              <input
                id="holiday-label"
                type="text"
                value={holidayLabel}
                onChange={(e) => setHolidayLabel(e.target.value)}
                placeholder="Mid-Term Break"
                maxLength={80}
                style={{
                  height: '38px',
                  padding: '0 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-surface)',
                  fontSize: '13px',
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label htmlFor="holiday-start" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-roles-on-surface-variant)' }}>
                Start Date
              </label>
              <input
                id="holiday-start"
                type="date"
                value={holidayStartDate}
                onChange={(e) => setHolidayStartDate(e.target.value)}
                style={{
                  height: '38px',
                  padding: '0 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-surface)',
                  fontSize: '13px',
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label htmlFor="holiday-end" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-roles-on-surface-variant)' }}>
                End Date (optional)
              </label>
              <input
                id="holiday-end"
                type="date"
                value={holidayEndDate}
                onChange={(e) => setHolidayEndDate(e.target.value)}
                style={{
                  height: '38px',
                  padding: '0 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-surface)',
                  fontSize: '13px',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => {
                  const label = holidayLabel.trim();
                  const startDate = holidayStartDate.trim();
                  const endDate = holidayEndDate.trim() || startDate;
                  if (!label || !startDate) {
                    setOperationalErrors(['Enter a holiday name and start date.']);
                    return;
                  }
                  if (startDate > endDate) {
                    setOperationalErrors(['Holiday start date must be on or before end date.']);
                    return;
                  }
                  setOperationalErrors([]);
                  const entry: SchoolHolidayEntry = {
                    id: editingHolidayId ?? `holiday_${Date.now()}`,
                    label,
                    startDate,
                    endDate,
                  };
                  setOperational((prev) => ({
                    ...prev,
                    schoolHolidays: editingHolidayId
                      ? prev.schoolHolidays.map((h) => (h.id === editingHolidayId ? entry : h))
                      : [...prev.schoolHolidays, entry],
                  }));
                  setHolidayLabel('');
                  setHolidayStartDate('');
                  setHolidayEndDate('');
                  setEditingHolidayId(null);
                }}
                style={{
                  height: '38px',
                  padding: '0 14px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-roles-primary)',
                  backgroundColor: 'var(--color-roles-surface)',
                  color: 'var(--color-roles-primary)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {editingHolidayId ? 'Update Holiday' : 'Add Holiday'}
              </button>
              {editingHolidayId && (
                <button
                  type="button"
                  onClick={() => {
                    setHolidayLabel('');
                    setHolidayStartDate('');
                    setHolidayEndDate('');
                    setEditingHolidayId(null);
                  }}
                  style={{
                    height: '38px',
                    padding: '0 12px',
                    borderRadius: '6px',
                    border: '1px solid var(--color-roles-outline-color)',
                    backgroundColor: 'var(--color-roles-surface)',
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </div>

          {operational.schoolHolidays.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' }}>
              {operational.schoolHolidays.map((holiday) => (
                <div
                  key={holiday.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1px solid var(--color-roles-outline-color)',
                    backgroundColor: 'var(--color-roles-surface)',
                    fontSize: '13px',
                  }}
                >
                  <span>
                    <strong>{holiday.label}</strong> &middot;{' '}
                    {holiday.startDate === holiday.endDate
                      ? holiday.startDate
                      : `${holiday.startDate} to ${holiday.endDate}`}
                  </span>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingHolidayId(holiday.id);
                        setHolidayLabel(holiday.label);
                        setHolidayStartDate(holiday.startDate);
                        setHolidayEndDate(holiday.endDate);
                      }}
                      style={{
                        border: 'none',
                        background: 'none',
                        color: 'var(--color-roles-primary)',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOperational((prev) => ({
                          ...prev,
                          schoolHolidays: prev.schoolHolidays.filter((h) => h.id !== holiday.id),
                        }));
                        if (editingHolidayId === holiday.id) {
                          setEditingHolidayId(null);
                          setHolidayLabel('');
                          setHolidayStartDate('');
                          setHolidayEndDate('');
                        }
                      }}
                      style={{
                        border: 'none',
                        background: 'none',
                        color: '#b91c1c',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            paddingTop: '8px',
            borderTop: '1px solid var(--color-roles-outline-variant)',
          }}
        >
          <button
            type="button"
            disabled={isSavingOperational}
            onClick={() => {
              setOperationalErrors([]);
              setOperationalSuccess(null);
              startOperationalTransition(async () => {
                const res = await saveOperationalSettingsAction(operational);
                if (!res.success) {
                  setOperationalErrors(res.errors || ['Unable to save operational settings.']);
                  return;
                }
                if (res.data) setOperational(res.data);
                setOperationalSuccess('Operational settings saved.');
              });
            }}
            style={{
              padding: '12px 24px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: isSavingOperational
                ? 'var(--color-roles-outline-color)'
                : 'var(--color-roles-primary)',
              color: 'var(--color-roles-on-primary)',
              fontSize: '14px',
              fontWeight: 700,
              cursor: isSavingOperational ? 'not-allowed' : 'pointer',
            }}
          >
            {isSavingOperational ? 'Saving Settings...' : 'Save Operational Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}

