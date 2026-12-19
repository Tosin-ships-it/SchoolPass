'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { DailyArrivalCodeData } from '@/lib/arrival/checkinService';

type LoadState = 'loading' | 'ready' | 'error';

function getManualCodeDigits(code?: string): string[] {
  if (!code || code.length < 6) {
    return ['-', '-', '-', '-', '-', '-'];
  }
  return code.slice(0, 6).split('');
}

function formatIssuedTime(iso?: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('en-US', {
      timeZone: 'Africa/Lagos',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '';
  }
}

function StatusPill({ data }: { data: DailyArrivalCodeData }) {
  const isClosed = data.isSchoolDay && !data.isWithinArrivalWindow;
  const bg = !data.isSchoolDay
    ? 'rgba(100, 116, 139, 0.1)'
    : isClosed
    ? 'rgba(220, 38, 38, 0.08)'
    : 'rgba(5, 150, 105, 0.1)';
  const fg = !data.isSchoolDay ? '#475569' : isClosed ? '#b91c1c' : '#047857';
  const border = !data.isSchoolDay
    ? 'rgba(100, 116, 139, 0.25)'
    : isClosed
    ? 'rgba(220, 38, 38, 0.22)'
    : 'rgba(5, 150, 105, 0.25)';
  const dot = !data.isSchoolDay ? '#64748b' : isClosed ? '#dc2626' : '#10b981';
  const label = !data.isSchoolDay
    ? 'Non-school day'
    : isClosed
    ? 'Arrival window closed'
    : 'Arrival window active';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '5px 12px',
        borderRadius: '999px',
        fontSize: '12px',
        fontWeight: 700,
        backgroundColor: bg,
        color: fg,
        border: `1px solid ${border}`,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: '7px',
          height: '7px',
          borderRadius: '50%',
          backgroundColor: dot,
          flexShrink: 0,
        }}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}

export function DashboardArrivalCodePanel() {
  const [data, setData] = useState<DailyArrivalCodeData | null>(null);
  const [state, setState] = useState<LoadState>('loading');
  const [error, setError] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showManualCode, setShowManualCode] = useState(false);

  const load = useCallback(async () => {
    setState('loading');
    setError(null);
    try {
      const res = await fetch('/api/arrival/code', {
        headers: { Accept: 'application/json' },
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Unable to load today’s gate arrival code.');
      }
      setData(json as DailyArrivalCodeData);
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load today’s gate arrival code.');
      setState('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCopyCode = async () => {
    if (!data?.manualCode) return;
    try {
      await navigator.clipboard.writeText(data.manualCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be restricted in non-HTTPS contexts
    }
  };

  const regenerate = async () => {
    setRegenerating(true);
    setError(null);
    try {
      const res = await fetch('/api/arrival/code', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to regenerate the gate arrival code.');
      }
      setData(json as DailyArrivalCodeData);
      setConfirmOpen(false);
      setCopied(false);
      setShowManualCode(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to regenerate the gate arrival code.');
    } finally {
      setRegenerating(false);
    }
  };

  const digits = getManualCodeDigits(data?.manualCode);
  const issuedTime = formatIssuedTime(data?.createdAt);

  return (
    <div
      style={{
        backgroundColor: 'var(--color-roles-surface)',
        border: '1px solid var(--color-roles-outline-color)',
        borderRadius: '10px',
        boxShadow: 'var(--effect-soft-shadow)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <style>{`
        .sp-dashboard-arrival-qr > svg { display: block; width: 100%; height: 100%; max-width: 100%; max-height: 100%; }
        @media (max-width: 640px) {
          .sp-arrival-mobile-hide {
            display: none !important;
          }
          .sp-arrival-header {
            padding: 14px 16px !important;
            gap: 10px !important;
          }
          .sp-arrival-main {
            padding: 16px !important;
            gap: 14px !important;
          }
          .sp-arrival-qr-card {
            width: 100% !important;
            padding: 12px !important;
          }
          .sp-arrival-qr-frame {
            width: 148px !important;
            padding: 10px !important;
          }
          .sp-arrival-digits-box {
            padding: 12px 10px !important;
            gap: 5px !important;
          }
          .sp-arrival-digit-tile {
            width: 36px !important;
            height: 42px !important;
            font-size: 18px !important;
          }
          .sp-arrival-guidance-card {
            padding: 10px 12px !important;
          }
          .sp-arrival-footer {
            padding: 12px 16px !important;
          }
          .sp-arrival-footer-actions {
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
            width: 100% !important;
            gap: 8px !important;
          }
          .sp-arrival-footer-btn {
            justify-content: center !important;
            padding: 9px 10px !important;
            font-size: 12px !important;
            white-space: nowrap !important;
          }
        }
      `}</style>
      {error && (
        <div
          role="alert"
          style={{
            margin: '16px 20px 0',
            padding: '11px 14px',
            borderRadius: '8px',
            backgroundColor: 'rgba(220, 38, 38, 0.08)',
            border: '1px solid rgba(220, 38, 38, 0.25)',
            color: '#b91c1c',
            fontSize: '13px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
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
            style={{ flexShrink: 0 }}
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {state === 'loading' && (
        <div
          aria-live="polite"
          style={{
            padding: '22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '9px',
                  backgroundColor: 'var(--color-roles-background)',
                }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div
                  style={{
                    width: '130px',
                    height: '11px',
                    borderRadius: '4px',
                    backgroundColor: 'var(--color-roles-background)',
                  }}
                />
                <div
                  style={{
                    width: '100px',
                    height: '16px',
                    borderRadius: '4px',
                    backgroundColor: 'var(--color-roles-background)',
                  }}
                />
              </div>
            </div>
            <div
              style={{
                width: '140px',
                height: '28px',
                borderRadius: '999px',
                backgroundColor: 'var(--color-roles-background)',
              }}
            />
          </div>
          <div style={{ fontSize: '13px', color: 'var(--color-roles-on-surface-variant)', padding: '12px 0' }}>
            Loading today’s gate arrival code…
          </div>
        </div>
      )}

      {state === 'error' && (
        <div style={{ padding: '20px 22px', display: 'flex', justifyContent: 'flex-start' }}>
          <button
            type="button"
            onClick={() => void load()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--color-roles-on-primary)',
              backgroundColor: 'var(--color-roles-primary)',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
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
            >
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
            Retry
          </button>
        </div>
      )}

      {state === 'ready' && data && (
        <>
          {/* Header Bar */}
          <div
            className="sp-arrival-header"
            style={{
              padding: '18px 22px',
              borderBottom: '1px solid var(--color-roles-outline-variant)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '9px',
                  backgroundColor: 'rgba(4, 76, 56, 0.09)',
                  color: 'var(--color-roles-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="14" width="7" height="7" rx="1" />
                  <rect x="3" y="14" width="7" height="7" rx="1" />
                </svg>
              </div>
              <div>
                <div
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: 'var(--color-roles-primary)',
                  }}
                >
                  Today’s Gate Arrival Pass
                </div>
                <div
                  style={{
                    fontSize: '17px',
                    fontWeight: 700,
                    color: 'var(--color-roles-on-surface)',
                    lineHeight: 1.25,
                  }}
                >
                  {data.formattedDate}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span
                className="sp-arrival-mobile-hide"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 10px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: 600,
                  backgroundColor: 'var(--color-roles-background)',
                  color: 'var(--color-roles-on-surface-variant)',
                  border: '1px solid var(--color-roles-outline-variant)',
                  whiteSpace: 'nowrap',
                }}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                {data.formattedWindow}
              </span>
              <StatusPill data={data} />
            </div>
          </div>

          {/* Main Pass Content */}
          <div
            className="sp-arrival-main"
            style={{
              padding: '22px',
              display: 'flex',
              alignItems: 'stretch',
              gap: '22px',
              flexWrap: 'wrap',
            }}
          >
            {/* Left Column: Framed QR Showcase */}
            <div
              className="sp-arrival-qr-card"
              style={{
                flex: '0 1 auto',
                minWidth: 0,
                maxWidth: '100%',
                boxSizing: 'border-box',
                padding: '14px',
                borderRadius: '10px',
                backgroundColor: 'var(--color-roles-background)',
                border: '1px solid var(--color-roles-outline-variant)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
              }}
            >
              <div
                className="sp-arrival-qr-frame"
                style={{
                  width: '180px',
                  padding: '12px',
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.06)',
                  display: 'inline-flex',
                  maxWidth: '100%',
                  boxSizing: 'border-box',
                  overflow: 'hidden',
                }}
              >
                <div
                  className="sp-dashboard-arrival-qr"
                  style={{
                    width: '100%',
                    aspectRatio: '1 / 1',
                    lineHeight: 0,
                  }}
                  dangerouslySetInnerHTML={{ __html: data.qrSvg }}
                />
              </div>
              <span
                className="sp-arrival-mobile-hide"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  color: 'var(--color-roles-on-surface-variant)',
                }}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 7V5a2 2 0 0 1 2-2h2" />
                  <path d="M17 3h2a2 2 0 0 1 2 2v2" />
                  <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
                  <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
                </svg>
                Scan QR at school gate
              </span>
            </div>

            {/* Right Column: Segmented 6-Digit Manual Pass & Metadata */}
            <div
              style={{
                flex: '1 1 280px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '14px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      color: 'var(--color-roles-on-surface-variant)',
                    }}
                  >
                    Manual 6-Digit Gate Code
                  </span>

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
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
                        gap: '5px',
                        padding: '4px 10px',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        borderRadius: '6px',
                        border: '1px solid var(--color-roles-outline-color)',
                        backgroundColor: 'var(--color-roles-surface)',
                        color: 'var(--color-roles-on-surface)',
                        cursor: 'pointer',
                      }}
                    >
                      {showManualCode ? (
                        <>
                          <svg
                            width="13"
                            height="13"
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
                          Hide
                        </>
                      ) : (
                        <>
                          <svg
                            width="13"
                            height="13"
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
                          Show
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopyCode()}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '4px 10px',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        borderRadius: '6px',
                        border: copied
                          ? '1px solid rgba(5, 150, 105, 0.3)'
                          : '1px solid var(--color-roles-outline-color)',
                        backgroundColor: copied
                          ? 'rgba(5, 150, 105, 0.1)'
                          : 'var(--color-roles-surface)',
                        color: copied ? '#047857' : 'var(--color-roles-on-surface)',
                        cursor: 'pointer',
                      }}
                    >
                      {copied ? (
                        <>
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          Copied
                        </>
                      ) : (
                        <>
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                          </svg>
                          Copy code
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Segmented Digit Tiles (masked by default behind eye toggle) */}
                <div
                  className="sp-arrival-digits-box"
                  aria-label={
                    showManualCode
                      ? `Manual gate code: ${data.manualCode}`
                      : 'Manual gate code hidden'
                  }
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    flexWrap: 'wrap',
                    padding: '16px 14px',
                    backgroundColor: 'var(--color-roles-background)',
                    border: '1px solid var(--color-roles-outline-variant)',
                    borderRadius: '10px',
                  }}
                >
                  {digits.map((digit, idx) => (
                    <span
                      key={`digit-${idx}`}
                      className="sp-arrival-digit-tile"
                      style={{
                        width: '40px',
                        height: '48px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '8px',
                        backgroundColor: 'var(--color-roles-surface)',
                        border: '1px solid var(--color-roles-outline-color)',
                        boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
                        fontSize: '22px',
                        fontWeight: 800,
                        fontFamily: 'monospace',
                        color: showManualCode
                          ? 'var(--color-roles-on-surface)'
                          : 'var(--color-roles-on-surface-variant)',
                      }}
                    >
                      {showManualCode ? digit : '•'}
                    </span>
                  ))}
                </div>
              </div>

              {/* Guidance & Issue Time */}
              <div
                className="sp-arrival-guidance-card sp-arrival-mobile-hide"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--color-roles-background)',
                  border: '1px solid var(--color-roles-outline-variant)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '3px 9px',
                      borderRadius: '999px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      backgroundColor: 'rgba(5, 150, 105, 0.1)',
                      color: '#047857',
                      border: '1px solid rgba(5, 150, 105, 0.22)',
                    }}
                  >
                    <span
                      style={{
                        width: '6px',
                        height: '6px',
                        borderRadius: '50%',
                        backgroundColor: '#10b981',
                      }}
                      aria-hidden="true"
                    />
                    Gate pass active
                  </span>

                  {issuedTime && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '11.5px',
                        color: 'var(--color-roles-on-surface-variant)',
                        fontWeight: 500,
                      }}
                    >
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      </svg>
                      Issued at {issuedTime} (WAT)
                    </span>
                  )}
                </div>
                <div
                  style={{
                    fontSize: '12.5px',
                    color: 'var(--color-roles-on-surface)',
                    lineHeight: 1.45,
                  }}
                >
                  Parents scan the QR code or enter this 6-digit pass to confirm daily drop-off at the school gate.
                </div>
              </div>
            </div>
          </div>

          {/* Confirmation Drawer (when regenerating) */}
          {confirmOpen && (
            <div
              role="dialog"
              aria-label="Confirm gate code replacement"
              style={{
                margin: '0 22px 18px',
                border: '1px solid rgba(220, 38, 38, 0.25)',
                borderRadius: '10px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                backgroundColor: 'rgba(220, 38, 38, 0.04)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(220, 38, 38, 0.1)',
                    color: '#dc2626',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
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
                  >
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                </div>
                <div>
                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--color-roles-on-surface)' }}>
                    Generate a new gate code?
                  </div>
                  <div
                    style={{
                      fontSize: '12.5px',
                      color: 'var(--color-roles-on-surface-variant)',
                      lineHeight: 1.5,
                      marginTop: '2px',
                    }}
                  >
                    This immediately invalidates the current QR pass and 6-digit code. Gate displays and parents will need the updated code.
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  disabled={regenerating}
                  style={{
                    padding: '8px 14px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    color: 'var(--color-roles-on-surface)',
                    backgroundColor: 'var(--color-roles-surface)',
                    border: '1px solid var(--color-roles-outline-color)',
                    borderRadius: '6px',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void regenerate()}
                  disabled={regenerating}
                  style={{
                    padding: '8px 16px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    color: '#ffffff',
                    backgroundColor: '#dc2626',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: regenerating ? 'not-allowed' : 'pointer',
                    opacity: regenerating ? 0.65 : 1,
                  }}
                >
                  {regenerating ? 'Generating…' : 'Yes, Generate New Code'}
                </button>
              </div>
            </div>
          )}

          {/* Footer Actions Bar */}
          <div
            className="sp-arrival-footer"
            style={{
              padding: '14px 22px',
              backgroundColor: 'var(--color-roles-background)',
              borderTop: '1px solid var(--color-roles-outline-variant)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <span
              className="sp-arrival-mobile-hide"
              style={{
                fontSize: '12px',
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              Shared school-wide entrance pass for today&apos;s drop-off.
            </span>

            <div
              className="sp-arrival-footer-actions"
              style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}
            >
              <Link
                href="/arrival-code"
                className="sp-arrival-footer-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  color: 'var(--color-roles-on-primary)',
                  backgroundColor: 'var(--color-roles-primary)',
                  border: 'none',
                  borderRadius: '6px',
                  textDecoration: 'none',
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
                >
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
                Open Gate Display
              </Link>

              <button
                type="button"
                className="sp-arrival-footer-btn"
                onClick={() => setConfirmOpen(true)}
                disabled={regenerating}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  color: 'var(--color-roles-on-surface)',
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '6px',
                  cursor: regenerating ? 'not-allowed' : 'pointer',
                  opacity: regenerating ? 0.6 : 1,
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
                >
                  <polyline points="23 4 23 10 17 10" />
                  <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                </svg>
                {regenerating ? 'Generating…' : 'Generate New Code'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
