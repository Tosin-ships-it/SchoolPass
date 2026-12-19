'use client';

import React, { useState, useEffect, useRef } from 'react';

interface StudentCheckinSummary {
  studentId: string;
  studentName: string;
  studentNumber: string;
}

interface StudentCheckinCardProps {
  studentId: string;
  studentName: string;
  studentNumber: string;
  parentEmail?: string;
  allStudents?: StudentCheckinSummary[];
  onArrivalConfirmed?: () => void;
  scope?: 'SINGLE' | 'ALL';
  onScopeChange?: (scope: 'SINGLE' | 'ALL') => void;
  onSelectStudent?: (studentId: string) => void;
  hideWardSelector?: boolean;
}

interface ArrivalStatusData {
  confirmed: boolean;
  arrival?: {
    id: string;
    date: string;
    time: string;
    timeFormatted: string;
    method: 'QR' | 'MANUAL_CODE';
    status: string;
  };
  isSchoolDay: boolean;
  isWithinArrivalWindow: boolean;
}

type CheckinViewMode = 'IDLE' | 'SCANNING' | 'MANUAL';

export function StudentCheckinCard({
  studentId,
  allStudents,
  onArrivalConfirmed,
  scope: controlledScope,
  onScopeChange,
  onSelectStudent,
  hideWardSelector = false,
}: StudentCheckinCardProps) {
  const hasMultipleWards = Boolean(allStudents && allStudents.length > 1);
  const [selectedWardId, setSelectedWardId] = useState<string>(studentId);
  const [internalScope, setInternalScope] = useState<'SINGLE' | 'ALL'>('SINGLE');
  const scope = controlledScope ?? internalScope;
  const setScope = (next: 'SINGLE' | 'ALL') => {
    if (controlledScope === undefined) {
      setInternalScope(next);
    }
    onScopeChange?.(next);
  };
  const [batchMessage, setBatchMessage] = useState<string | null>(null);
  const [status, setStatus] = useState<ArrivalStatusData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    setSelectedWardId(studentId);
  }, [studentId]);

  // View mode: 'IDLE' (default button), 'SCANNING' (camera viewfinder), 'MANUAL' (6-digit input)
  const [viewMode, setViewMode] = useState<CheckinViewMode>('IDLE');

  // Manual 6-digit code state
  const [manualCode, setManualCode] = useState<string>('');

  // Submission & error states
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Camera scanner refs and state
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<number | null>(null);

  // 1. Fetch arrival status on mount and when studentId or scope changes
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);
    setBatchMessage(null);
    setViewMode('IDLE');
    setManualCode('');

    async function fetchStatus() {
      try {
        if (scope === 'ALL' && allStudents && allStudents.length > 1) {
          const responses = await Promise.all(
            allStudents.map((s) =>
              fetch(`/api/arrival/status?studentId=${encodeURIComponent(s.studentId)}`)
                .then((r) => (r.ok ? r.json() : null))
                .catch(() => null)
            )
          );
          if (!isMounted) return;
          const valid = responses.filter((d) => d && d.success);
          if (valid.length > 0) {
            const allConfirmed =
              valid.length === allStudents.length &&
              valid.every((d) => Boolean(d.confirmed && d.arrival));
            const first = valid[0];
            setStatus({
              confirmed: allConfirmed,
              arrival: allConfirmed ? first.arrival : undefined,
              isSchoolDay: first.isSchoolDay,
              isWithinArrivalWindow: first.isWithinArrivalWindow,
            });
            if (allConfirmed) {
              setBatchMessage(`All ${allStudents.length} wards are confirmed for today.`);
            }
          }
          return;
        }

        const res = await fetch(`/api/arrival/status?studentId=${encodeURIComponent(selectedWardId)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (isMounted && data.success) {
          setStatus(data);
        }
      } catch {
        // Fallback gracefully
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchStatus();

    return () => {
      isMounted = false;
    };
  }, [selectedWardId, scope, allStudents]);

  // 2. Camera scanner management
  const stopCamera = () => {
    if (scanIntervalRef.current) {
      window.clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator?.mediaDevices?.getUserMedia) {
        throw new Error('Camera access is not supported by your browser or device.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      // BarcodeDetector API for ISO/IEC QR Codes
      if ('BarcodeDetector' in window) {
        type BarcodeDetectorLike = {
          detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
        };
        const BarcodeDetectorCtor = (
          window as unknown as {
            BarcodeDetector: new (opts: { formats: string[] }) => BarcodeDetectorLike;
          }
        ).BarcodeDetector;
        const barcodeDetector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
        scanIntervalRef.current = window.setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const barcodes = await barcodeDetector.detect(videoRef.current);
            if (barcodes && barcodes.length > 0) {
              const rawVal = barcodes[0].rawValue;
              if (rawVal) {
                stopCamera();
                handleConfirm(rawVal, 'QR');
              }
            }
          } catch {
            // Ignore frame detection errors
          }
        }, 300);
      }
    } catch (err: unknown) {
      const errName = err instanceof Error ? err.name : '';
      const errMsg = err instanceof Error ? err.message : '';
      setCameraError(
        errName === 'NotAllowedError' || errName === 'PermissionDeniedError'
          ? 'Camera permission denied. Please allow camera access or enter the 6-digit gate code instead.'
          : errMsg || 'Unable to access camera on this device. Please enter the 6-digit gate code instead.'
      );
      stopCamera();
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (viewMode !== 'SCANNING') {
      stopCamera();
    }
  }, [viewMode]);

  // 3. Submit confirmation (QR or Manual Code) via existing server endpoint
  const handleConfirm = async (codeValue: string, method: 'QR' | 'MANUAL_CODE') => {
    const cleanCode = codeValue.trim();
    if (!cleanCode) {
      setError('Please enter or scan the arrival code.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const isBatch = scope === 'ALL' && allStudents && allStudents.length > 1;
      const res = await fetch('/api/arrival/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isBatch
            ? {
                studentIds: allStudents.map((s) => s.studentId),
                code: cleanCode,
                method,
              }
            : {
                studentId: selectedWardId,
                code: cleanCode,
                method,
              }
        ),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to confirm arrival. Please try again.');
      }

      const recordedTime = data.arrival?.time
        ? new Date(data.arrival.time).toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        })
        : 'now';

      if (isBatch && data.message) {
        setBatchMessage(data.message);
      } else {
        setBatchMessage(null);
      }

      // Update state to confirmed
      setStatus({
        confirmed: true,
        arrival: {
          id: data.arrival?.id || 'arr_confirmed',
          date: data.arrival?.date || new Date().toISOString(),
          time: data.arrival?.time || new Date().toISOString(),
          timeFormatted: recordedTime,
          method,
          status: 'CONFIRMED',
        },
        isSchoolDay: true,
        isWithinArrivalWindow: true,
      });

      setViewMode('IDLE');
      setManualCode('');

      if (onArrivalConfirmed) {
        onArrivalConfirmed();
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isConfirmed = Boolean(status?.confirmed && status.arrival);
  const methodLabel =
    status?.arrival?.method === 'QR' ? 'Gate QR' : 'Manual Code';

  // ========================================================
  // 1. STATE AFTER SUCCESSFUL CHECK-IN (or already confirmed)
  // ========================================================
  if (isConfirmed && status?.arrival) {
    return (
      <div
        className="sp-checkin-confirmed"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          padding: '16px 18px',
          borderRadius: '10px',
          backgroundColor: 'rgba(5, 150, 105, 0.06)',
          border: '1px solid rgba(5, 150, 105, 0.22)',
        }}
      >
        <style>{`
          @media (max-width: 640px) {
            .sp-checkin-confirmed {
              padding: 12px 14px !important;
              gap: 6px !important;
            }
            .sp-checkin-confirmed-note {
              padding-left: 0 !important;
              font-size: 12px !important;
            }
          }
        `}</style>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                width: '22px',
                height: '22px',
                borderRadius: '999px',
                backgroundColor: 'rgba(5, 150, 105, 0.14)',
                color: '#047857',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
              aria-hidden="true"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </span>
            <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#065f46' }}>
              Morning Arrival Confirmed
            </span>
          </div>

          <span
            style={{
              fontSize: '11.5px',
              fontWeight: 600,
              color: '#047857',
              backgroundColor: 'rgba(5, 150, 105, 0.12)',
              border: '1px solid rgba(5, 150, 105, 0.2)',
              padding: '3px 10px',
              borderRadius: '999px',
              whiteSpace: 'nowrap',
            }}
          >
            {status.arrival.timeFormatted} · {methodLabel}
          </span>
        </div>

        <div className="sp-checkin-confirmed-note" style={{ fontSize: '12.5px', color: '#047857', paddingLeft: '30px' }}>
          {batchMessage || 'Official attendance recorded as Present for today.'}
        </div>

        {hasMultipleWards && allStudents && !hideWardSelector && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px', paddingLeft: '30px', marginTop: '2px' }}>
            <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
              <select
                aria-label="Select ward"
                value={selectedWardId}
                onChange={(e) => {
                  setSelectedWardId(e.target.value);
                  setScope('SINGLE');
                  onSelectStudent?.(e.target.value);
                }}
                style={{
                  appearance: 'none',
                  WebkitAppearance: 'none',
                  padding: '4px 28px 4px 10px',
                  borderRadius: '999px',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: scope === 'SINGLE' ? '1px solid #047857' : '1px solid rgba(5, 150, 105, 0.28)',
                  backgroundColor: scope === 'SINGLE' ? '#047857' : '#ffffff',
                  color: scope === 'SINGLE' ? '#ffffff' : '#065f46',
                }}
              >
                {allStudents.map((s) => (
                  <option key={s.studentId} value={s.studentId} style={{ color: '#0f172a', backgroundColor: '#ffffff' }}>
                    {s.studentName}
                  </option>
                ))}
              </select>
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke={scope === 'SINGLE' ? '#ffffff' : '#065f46'}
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
              onClick={() => setScope('ALL')}
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: 'pointer',
                border: scope === 'ALL' ? '1px solid #047857' : '1px solid rgba(5, 150, 105, 0.28)',
                backgroundColor: scope === 'ALL' ? '#047857' : '#ffffff',
                color: scope === 'ALL' ? '#ffffff' : '#065f46',
              }}
            >
              All {allStudents.length} wards at once
            </button>
          </div>
        )}
      </div>
    );
  }

  // ========================================================
  // 2. STATE BEFORE CHECK-IN (Embedded directly in student card)
  // ========================================================
  return (
    <div
      className="sp-checkin-box"
      style={{
        display: 'flex',
        flexDirection: 'column',
        padding: '18px 20px',
        borderRadius: '10px',
        backgroundColor: 'var(--color-roles-background)',
        border: '1px solid var(--color-roles-outline-variant)',
        gap: '16px',
      }}
    >
      <style>{`
        .sp-checkin-m-only {
          display: none;
        }
        @media (max-width: 640px) {
          .sp-checkin-box {
            padding: 14px !important;
            gap: 10px !important;
          }
          .sp-checkin-d-only {
            display: none !important;
          }
          .sp-checkin-m-only {
            display: inline !important;
          }
          .sp-checkin-header {
            align-items: center !important;
            gap: 8px !important;
          }
          .sp-checkin-status-pill {
            padding: 2px 8px !important;
            font-size: 11px !important;
          }
          .sp-checkin-idle {
            padding: 14px 12px !important;
            gap: 10px !important;
          }
          .sp-checkin-qr-badge {
            width: 42px !important;
            height: 42px !important;
            border-radius: 10px !important;
          }
          .sp-checkin-idle-desc {
            display: none !important;
          }
          .sp-checkin-scan-btn {
            max-width: none !important;
            padding: 10px 16px !important;
            font-size: 13px !important;
          }
        }
      `}</style>
      {/* Header Row: Title & Status Badge */}
      <div
        className="sp-checkin-header"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span
            style={{
              fontSize: '14.5px',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface)',
              lineHeight: 1.25,
            }}
          >
            Confirm Gate Arrival
          </span>
          <span
            className="sp-checkin-d-only"
            style={{
              fontSize: '12px',
              color: 'var(--color-roles-on-surface-variant)',
              lineHeight: 1.35,
            }}
          >
            Scan the entrance QR code or enter the daily 6-digit pass.
          </span>
        </div>

        {loading ? (
          <span
            className="sp-checkin-status-pill"
            style={{
              fontSize: '11.5px',
              fontWeight: 500,
              color: 'var(--color-roles-on-surface-variant)',
              backgroundColor: 'var(--color-roles-surface)',
              border: '1px solid var(--color-roles-outline-variant)',
              padding: '3px 10px',
              borderRadius: '999px',
              whiteSpace: 'nowrap',
            }}
          >
            <span className="sp-checkin-d-only">Checking status...</span>
            <span className="sp-checkin-m-only">Checking...</span>
          </span>
        ) : (
          <span
            className="sp-checkin-status-pill"
            style={{
              fontSize: '11.5px',
              fontWeight: 600,
              color: 'var(--color-roles-on-surface-variant)',
              backgroundColor: 'var(--color-roles-surface)',
              border: '1px solid var(--color-roles-outline-variant)',
              padding: '3px 10px',
              borderRadius: '999px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap',
            }}
          >
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                backgroundColor: '#94a3b8',
              }}
            />
            <span className="sp-checkin-d-only">Not checked in today</span>
            <span className="sp-checkin-m-only">Not checked in</span>
          </span>
        )}
      </div>

      {hasMultipleWards && allStudents && !hideWardSelector && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
            <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
              <select
                aria-label="Select ward"
                value={selectedWardId}
                onChange={(e) => {
                  setSelectedWardId(e.target.value);
                  setScope('SINGLE');
                  onSelectStudent?.(e.target.value);
                }}
                style={{
                  appearance: 'none',
                  WebkitAppearance: 'none',
                  padding: '5px 30px 5px 12px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border:
                    scope === 'SINGLE'
                      ? '1px solid var(--color-roles-primary)'
                      : '1px solid var(--color-roles-outline-variant)',
                  backgroundColor:
                    scope === 'SINGLE'
                      ? 'rgba(8, 126, 139, 0.1)'
                      : 'var(--color-roles-surface)',
                  color:
                    scope === 'SINGLE'
                      ? 'var(--color-roles-primary)'
                      : 'var(--color-roles-on-surface-variant)',
                }}
              >
                {allStudents.map((s) => (
                  <option key={s.studentId} value={s.studentId} style={{ color: '#0f172a', backgroundColor: '#ffffff' }}>
                    {s.studentName}
                  </option>
                ))}
              </select>
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke={scope === 'SINGLE' ? 'var(--color-roles-primary)' : 'var(--color-roles-on-surface-variant)'}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                style={{ position: 'absolute', right: '11px', pointerEvents: 'none' }}
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
            <button
              type="button"
              onClick={() => setScope('ALL')}
              style={{
                padding: '5px 12px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                border:
                  scope === 'ALL'
                    ? '1px solid var(--color-roles-primary)'
                    : '1px solid var(--color-roles-outline-variant)',
                backgroundColor:
                  scope === 'ALL'
                    ? 'rgba(8, 126, 139, 0.1)'
                    : 'var(--color-roles-surface)',
                color:
                  scope === 'ALL'
                    ? 'var(--color-roles-primary)'
                    : 'var(--color-roles-on-surface-variant)',
              }}
            >
              All {allStudents.length} wards at once
            </button>
          </div>
          {scope === 'ALL' && (
            <span
              style={{
                fontSize: '11.5px',
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              Signing in: {allStudents.map((s) => s.studentName).join(', ')}
            </span>
          )}
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div
          style={{
            width: '100%',
            padding: '9px 12px',
            borderRadius: '8px',
            backgroundColor: 'rgba(220, 38, 38, 0.08)',
            border: '1px solid rgba(220, 38, 38, 0.22)',
            color: '#b91c1c',
            fontSize: '12.5px',
            fontWeight: 600,
            textAlign: 'left',
            boxSizing: 'border-box',
          }}
        >
          ⚠ {error}
        </div>
      )}

      {/* VIEW 1: IDLE (Default Primary Action) */}
      {viewMode === 'IDLE' && (
        <div
          className="sp-checkin-idle"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '12px',
            padding: '16px 12px',
            borderRadius: '8px',
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-variant)',
          }}
        >
          {/* QR Icon Badge */}
          <div
            className="sp-checkin-qr-badge"
            style={{
              width: '50px',
              height: '50px',
              borderRadius: '12px',
              backgroundColor: 'rgba(8, 126, 139, 0.08)',
              border: '1px solid rgba(8, 126, 139, 0.18)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-roles-primary)',
            }}
            aria-hidden="true"
          >
            <svg
              width="25"
              height="25"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect width="5" height="5" x="3" y="3" rx="1" />
              <rect width="5" height="5" x="16" y="3" rx="1" />
              <rect width="5" height="5" x="3" y="16" rx="1" />
              <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
              <path d="M21 21v.01" />
              <path d="M12 7v3a2 2 0 0 1-2 2H7" />
              <path d="M3 12h.01" />
              <path d="M12 3h.01" />
              <path d="M12 16v.01" />
              <path d="M16 12h1" />
              <path d="M21 12v.01" />
              <path d="M12 21v-1" />
            </svg>
          </div>

          <div
            className="sp-checkin-idle-desc"
            style={{
              fontSize: '13px',
              color: 'var(--color-roles-on-surface-variant)',
              lineHeight: 1.45,
              maxWidth: '360px',
            }}
          >
            Scan the QR code displayed at the school entrance to confirm your child&apos;s arrival.
          </div>

          <button
            type="button"
            disabled={loading}
            className="sp-checkin-scan-btn"
            onClick={() => {
              setError(null);
              setViewMode('SCANNING');
              startCamera();
            }}
            style={{
              width: '100%',
              maxWidth: '260px',
              padding: '10px 20px',
              fontSize: '13.5px',
              fontWeight: 700,
              backgroundColor: 'var(--color-roles-primary)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              cursor: loading ? 'default' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 2px 6px rgba(8, 126, 139, 0.18)',
              opacity: loading ? 0.7 : 1,
            }}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
            <span>Open QR Scanner</span>
          </button>

          {/* Understated text link directly beneath */}
          <button
            type="button"
            onClick={() => {
              setError(null);
              setViewMode('MANUAL');
            }}
            style={{
              background: 'none',
              border: 'none',
              padding: '2px 8px',
              color: 'var(--color-roles-on-surface-variant)',
              fontSize: '12px',
              cursor: 'pointer',
            }}
          >
            <span className="sp-checkin-d-only">Can&apos;t scan the QR code?{' '}</span>
            <span
              style={{
                textDecoration: 'underline',
                textUnderlineOffset: '3px',
                fontWeight: 600,
                color: 'var(--color-roles-primary)',
              }}
            >
              <span className="sp-checkin-d-only">Enter code instead</span>
              <span className="sp-checkin-m-only">Enter 6-digit code</span>
            </span>
          </button>
        </div>
      )}

      {/* VIEW 2: ACTIVE QR CAMERA SCANNING */}
      {viewMode === 'SCANNING' && (
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '12px',
            padding: '16px 12px',
            borderRadius: '8px',
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-variant)',
          }}
        >
          <div style={{ fontSize: '12.5px', color: 'var(--color-roles-on-surface-variant)', fontWeight: 500 }}>
            Point camera at the QR code displayed at the school gate
          </div>

          {/* Viewfinder frame */}
          <div
            style={{
              width: '100%',
              maxWidth: '280px',
              height: '240px',
              borderRadius: '10px',
              backgroundColor: '#0f172a',
              border: '1px solid rgba(8, 126, 139, 0.25)',
              overflow: 'hidden',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.14)',
            }}
          >
            <video
              ref={videoRef}
              playsInline
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />

            {/* Scanner reticle overlay */}
            <div
              style={{
                position: 'absolute',
                width: '160px',
                height: '160px',
                border: '2px solid #2dd4bf',
                borderRadius: '10px',
                pointerEvents: 'none',
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.45)',
              }}
            />
          </div>

          {cameraError && (
            <div
              style={{
                fontSize: '12px',
                color: '#b91c1c',
                backgroundColor: 'rgba(220, 38, 38, 0.08)',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid rgba(220, 38, 38, 0.22)',
                maxWidth: '280px',
                lineHeight: 1.4,
              }}
            >
              {cameraError}
            </div>
          )}

          {submitting && (
            <div style={{ fontSize: '13px', color: 'var(--color-roles-primary)', fontWeight: 600 }}>
              Verifying gate QR code...
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setViewMode('IDLE');
                setError(null);
              }}
              style={{
                padding: '7px 16px',
                borderRadius: '8px',
                backgroundColor: 'var(--color-roles-background)',
                border: '1px solid var(--color-roles-outline-color)',
                color: 'var(--color-roles-on-surface)',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancel Scanning
            </button>

            <button
              type="button"
              onClick={() => {
                stopCamera();
                setViewMode('MANUAL');
                setError(null);
              }}
              style={{
                background: 'none',
                border: 'none',
                padding: '2px 6px',
                color: 'var(--color-roles-on-surface-variant)',
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              Can&apos;t scan the QR code?{' '}
              <span
                style={{
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px',
                  fontWeight: 600,
                  color: 'var(--color-roles-primary)',
                }}
              >
                Enter code instead
              </span>
            </button>
          </div>
        </div>
      )}

      {/* VIEW 3: SECONDARY MANUAL SIX-DIGIT ENTRY */}
      {viewMode === 'MANUAL' && (
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '12px',
            padding: '16px 12px',
            borderRadius: '8px',
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-variant)',
          }}
        >
          {/* Way to return to the QR scanner option */}
          <button
            type="button"
            onClick={() => {
              setViewMode('IDLE');
              setError(null);
              setManualCode('');
            }}
            style={{
              background: 'none',
              border: 'none',
              padding: '2px 6px',
              color: 'var(--color-roles-primary)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            ← Return to QR scanner
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleConfirm(manualCode, 'MANUAL_CODE');
            }}
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <label
              htmlFor={`gateCodeInput-${studentId}`}
              style={{
                fontSize: '12.5px',
                fontWeight: 600,
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              Enter 6-digit gate code displayed at entrance:
            </label>

            <input
              id={`gateCodeInput-${studentId}`}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={manualCode}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                setManualCode(val);
                setError(null);
              }}
              placeholder="000000"
              autoFocus
              style={{
                width: '200px',
                height: '46px',
                textAlign: 'center',
                fontSize: '22px',
                fontWeight: 700,
                letterSpacing: '0.28em',
                fontFamily: 'monospace',
                borderRadius: '8px',
                border: '1.5px solid var(--color-roles-outline-color)',
                backgroundColor: 'var(--color-roles-background)',
                color: 'var(--color-roles-on-surface)',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />

            <button
              type="submit"
              disabled={submitting || manualCode.length !== 6}
              style={{
                width: '100%',
                maxWidth: '220px',
                padding: '10px 18px',
                fontSize: '13.5px',
                fontWeight: 700,
                backgroundColor: 'var(--color-roles-primary)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                cursor: submitting || manualCode.length !== 6 ? 'not-allowed' : 'pointer',
                opacity: submitting || manualCode.length !== 6 ? 0.55 : 1,
                boxShadow:
                  submitting || manualCode.length !== 6
                    ? 'none'
                    : '0 2px 6px rgba(8, 126, 139, 0.18)',
              }}
            >
              {submitting ? 'Verifying Code...' : 'Confirm Arrival'}
            </button>
          </form>
        </div>
      )}

      {/* Subtle Supporting Info */}
      <div
        style={{
          borderTop: '1px solid var(--color-roles-outline-variant)',
          paddingTop: '10px',
          fontSize: '11.5px',
          color: 'var(--color-roles-on-surface-variant)',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          justifyContent: 'center',
          textAlign: 'center',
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
          style={{ flexShrink: 0, color: 'var(--color-roles-primary)' }}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        <span>
          Arrival window: <strong>6:30 AM–10:00 AM on school mornings</strong>. Active on official school days.
        </span>
      </div>
    </div>
  );
}
