'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import type { DailyArrivalCodeData } from '@/lib/arrival/checkinService';

export type ArrivalCodeOrigin = 'dashboard' | 'attendance';

interface ArrivalCodeManagerProps {
  initialCodeData: DailyArrivalCodeData;
  userName: string;
  userRole?: string;
  origin?: ArrivalCodeOrigin;
}

export function ArrivalCodeManager({
  initialCodeData,
  userName,
  origin = 'dashboard',
}: ArrivalCodeManagerProps) {
  const isAttendanceFlow = origin === 'attendance';
  const [codeData, setCodeData] = useState<DailyArrivalCodeData>(initialCodeData);
  const [regenerating, setRegenerating] = useState<boolean>(false);
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showManualCode, setShowManualCode] = useState<boolean>(false);

  // Monitor fullscreen change events
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback if browser blocks fullscreen
    }
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    setError(null);
    setSuccessNotice(null);

    try {
      const res = await fetch('/api/arrival/code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to regenerate arrival code.');
      }

      setCodeData(data);
      setShowConfirmModal(false);
      setShowManualCode(false);
      setSuccessNotice('New gate arrival code generated successfully.');
      setTimeout(() => setSuccessNotice(null), 4000);
    } catch (err: unknown) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Unable to regenerate code. Please try again.'
      );
    } finally {
      setRegenerating(false);
    }
  };

  // Raw 6-digit code; letter-spacing provides the visual spacing.
  const formattedManualCode = codeData.manualCode || '------';

  const windowStatusBadge = (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '4px 12px',
        borderRadius: '999px',
        fontSize: '12px',
        fontWeight: 700,
        backgroundColor: !codeData.isSchoolDay
          ? '#f1f5f9'
          : codeData.isWithinArrivalWindow
          ? '#f0fdf4'
          : '#fef2f2',
        color: !codeData.isSchoolDay
          ? '#475569'
          : codeData.isWithinArrivalWindow
          ? '#15803d'
          : '#991b1b',
        border: `1px solid ${
          !codeData.isSchoolDay
            ? '#cbd5e1'
            : codeData.isWithinArrivalWindow
            ? '#bbf7d0'
            : '#fecaca'
        }`,
      }}
    >
      <span
        style={{
          width: '7px',
          height: '7px',
          borderRadius: '50%',
          backgroundColor: !codeData.isSchoolDay
            ? '#64748b'
            : codeData.isWithinArrivalWindow
            ? '#16a34a'
            : '#dc2626',
        }}
      />
      {!codeData.isSchoolDay
        ? 'Non-School Day'
        : codeData.isWithinArrivalWindow
        ? 'Arrival Window Active (6:30 AM – 10:00 AM)'
        : 'Arrival Window Closed'}
    </div>
  );

  const manualFallbackBox = (
    <div
      style={{
        backgroundColor: '#f8fafc',
        border: '2px dashed #94a3b8',
        borderRadius: '8px',
        padding: '12px 24px',
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
        }}
      >
        <div
          aria-label={
            showManualCode
              ? `Manual gate code: ${formattedManualCode}`
              : 'Manual gate code hidden'
          }
          style={{
            fontSize: isFullscreen ? '38px' : '32px',
            fontWeight: 800,
            fontFamily: 'monospace',
            letterSpacing: '0.18em',
            color: '#0f172a',
          }}
        >
          {showManualCode ? formattedManualCode : '••••••'}
        </div>
        <button
          type="button"
          onClick={() => setShowManualCode((prev) => !prev)}
          aria-label={
            showManualCode ? 'Hide 6-digit fallback code' : 'Show 6-digit fallback code'
          }
          aria-pressed={showManualCode}
          title={showManualCode ? 'Hide code' : 'Show code'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '36px',
            height: '36px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            backgroundColor: '#ffffff',
            color: '#475569',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          {showManualCode ? (
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          ) : (
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
      <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px', textAlign: 'center' }}>
        6-digit fallback for parents unable to scan the QR pass
      </div>
    </div>
  );

  return (
    <div
      style={{
        minHeight: '100dvh',
        backgroundColor: 'var(--color-roles-background, #f8fafc)',
        color: 'var(--color-roles-on-background, #0f172a)',
        padding: isFullscreen ? '20px' : '24px 20px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: isFullscreen ? '720px' : '640px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        {/* Navigation & Header (Hidden in Fullscreen or Print) */}
        {!isFullscreen && (
          <header
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingBottom: '16px',
              borderBottom: '1px solid var(--color-roles-outline-variant, #e2e8f0)',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Link
                href={isAttendanceFlow ? '/attendance' : '/dashboard'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: 'var(--color-roles-primary, #0284c7)',
                  textDecoration: 'none',
                }}
              >
                &larr; {isAttendanceFlow ? 'Attendance' : 'Dashboard'}
              </Link>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={toggleFullscreen}
                style={{
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: 600,
                  backgroundColor: 'var(--color-roles-surface, #ffffff)',
                  border: '1px solid var(--color-roles-outline-variant, #cbd5e1)',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  color: 'var(--color-roles-on-surface, #0f172a)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                ⛶ Fullscreen Gate Mode
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: 600,
                  backgroundColor: 'var(--color-roles-surface, #ffffff)',
                  border: '1px solid var(--color-roles-outline-variant, #cbd5e1)',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  color: 'var(--color-roles-on-surface, #0f172a)',
                }}
              >
                🖨 Print Poster
              </button>
            </div>
          </header>
        )}

        {/* Success or Error alerts */}
        {successNotice && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '6px',
              backgroundColor: '#f0fdf4',
              border: '1px solid #86efac',
              color: '#166534',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            ✓ {successNotice}
          </div>
        )}

        {error && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '6px',
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#991b1b',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            ⚠ {error}
          </div>
        )}

        {/* Main School Gate Display Card */}
        <div
          style={{
            backgroundColor: 'var(--color-roles-surface, #ffffff)',
            borderRadius: '12px',
            border: '2px solid var(--color-roles-primary, #0284c7)',
            boxShadow: '0 4px 16px -2px rgba(0, 0, 0, 0.08)',
            padding: isFullscreen ? '32px 24px' : '28px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '16px',
          }}
        >
          {/* School Badge & Date Header */}
          <div>
            <div
              style={{
                fontSize: '13px',
                fontWeight: 700,
                color: 'var(--color-roles-primary, #0284c7)',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                marginBottom: '4px',
              }}
            >
              SchoolPass Gate Arrival Pass
            </div>
            <h1
              style={{
                margin: 0,
                fontSize: isFullscreen ? '28px' : '22px',
                fontWeight: 800,
                color: 'var(--color-roles-on-surface, #0f172a)',
              }}
            >
              {codeData.formattedDate}
            </h1>
          </div>

          {windowStatusBadge}

          {/* QR Code Container */}
          <div
            style={{
              padding: '16px',
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              display: 'inline-flex',
              justifyContent: 'center',
              alignItems: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
            }}
          >
            <div
              style={{
                width: isFullscreen ? '280px' : '240px',
                height: isFullscreen ? '280px' : '240px',
              }}
              dangerouslySetInnerHTML={{ __html: codeData.qrSvg }}
            />
          </div>

          <p
            style={{
              margin: '0',
              fontSize: '14px',
              fontWeight: 600,
              color: 'var(--color-roles-on-surface, #334155)',
            }}
          >
            Scan with the SchoolPass Parent App at the gate
          </p>

          {/* Divider */}
          <div
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              margin: '4px 0',
            }}
          >
            <div style={{ flex: 1, height: '1px', backgroundColor: '#e2e8f0' }} />
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: '#64748b',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              Or Manual Gate Code
            </span>
            <div style={{ flex: 1, height: '1px', backgroundColor: '#e2e8f0' }} />
          </div>

          {manualFallbackBox}

          {/* Gate Instructions / Footer Info */}
          <div
            style={{
              fontSize: '12px',
              color: '#64748b',
              marginTop: '4px',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
            }}
          >
            <span>Valid for today ({codeData.formattedDate}) until 10:00 AM Lagos time.</span>
            <span>Shared school gate pass. Scoped to {userName}&apos;s school.</span>
          </div>
        </div>

        {/* Staff Administration & Regeneration Controls */}
        {!isFullscreen && (
          <div
            style={{
              backgroundColor: 'var(--color-roles-surface, #ffffff)',
              borderRadius: '8px',
              border: '1px solid var(--color-roles-outline-variant, #e2e8f0)',
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700 }}>Security & Code Controls</div>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                Regenerate if today&apos;s code was compromised or shared outside the gate.
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowConfirmModal(true)}
              disabled={regenerating}
              style={{
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 600,
                color: '#991b1b',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '6px',
                cursor: regenerating ? 'not-allowed' : 'pointer',
                opacity: regenerating ? 0.6 : 1,
              }}
            >
              {regenerating ? 'Regenerating...' : 'Regenerate Daily Code'}
            </button>
          </div>
        )}

        {/* Confirmation Modal for Code Regeneration */}
        {showConfirmModal && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              padding: '16px',
            }}
          >
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '10px',
                padding: '24px',
                maxWidth: '440px',
                width: '100%',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <h2
                style={{
                  margin: 0,
                  fontSize: '18px',
                  fontWeight: 700,
                  color: '#0f172a',
                }}
              >
                Regenerate Daily Gate Code?
              </h2>

              <p style={{ margin: 0, fontSize: '14px', color: '#475569', lineHeight: 1.5 }}>
                Regenerating will immediately invalidate the active QR pass and 6-digit code.
                Any parent at the gate will need to scan or enter the new code.
              </p>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  marginTop: '4px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  disabled={regenerating}
                  style={{
                    padding: '8px 16px',
                    fontSize: '13px',
                    fontWeight: 600,
                    backgroundColor: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    color: '#475569',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRegenerate}
                  disabled={regenerating}
                  style={{
                    padding: '8px 16px',
                    fontSize: '13px',
                    fontWeight: 600,
                    backgroundColor: '#dc2626',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: regenerating ? 'not-allowed' : 'pointer',
                    color: '#ffffff',
                  }}
                >
                  {regenerating ? 'Regenerating...' : 'Yes, Regenerate Code'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
