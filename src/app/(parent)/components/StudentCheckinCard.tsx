'use client';

import React, { useState, useEffect, useRef } from 'react';

interface StudentCheckinCardProps {
  studentId: string;
  studentName: string;
  studentNumber: string;
  parentEmail?: string;
  onArrivalConfirmed?: () => void;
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
  onArrivalConfirmed,
}: StudentCheckinCardProps) {
  const [status, setStatus] = useState<ArrivalStatusData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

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

  // 1. Fetch arrival status on mount and when studentId changes
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);
    setViewMode('IDLE');
    setManualCode('');

    async function fetchStatus() {
      try {
        const res = await fetch(`/api/arrival/status?studentId=${encodeURIComponent(studentId)}`);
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
  }, [studentId]);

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
      const res = await fetch('/api/arrival/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId,
          code: cleanCode,
          method,
        }),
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
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          padding: '12px 14px',
          borderRadius: '8px',
          backgroundColor: '#f0fdf4',
          border: '1px solid #bbf7d0',
        }}
      >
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
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: '#16a34a',
                flexShrink: 0,
              }}
            />
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#166534' }}>
              Morning Arrival Confirmed
            </span>
          </div>

          <span
            style={{
              fontSize: '12px',
              fontWeight: 600,
              color: '#15803d',
              backgroundColor: '#dcfce7',
              padding: '2px 8px',
              borderRadius: '4px',
            }}
          >
            {status.arrival.timeFormatted} · {methodLabel}
          </span>
        </div>

        <div style={{ fontSize: '12px', color: '#166534', paddingLeft: '16px' }}>
          Official attendance recorded as Present for today.
        </div>
      </div>
    );
  }

  // ========================================================
  // 2. STATE BEFORE CHECK-IN (Embedded directly in student card)
  // ========================================================
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        padding: '14px 16px',
        borderRadius: '8px',
        backgroundColor: 'var(--color-roles-surface-variant, #f8fafc)',
        border: '1px solid var(--color-roles-outline-variant, #e2e8f0)',
        gap: '12px',
      }}
    >
      {/* Header Row: Title & Status Badge */}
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
          <span
            style={{
              fontSize: '14px',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface, #0f172a)',
              lineHeight: 1.2,
            }}
          >
            Confirm Gate Arrival
          </span>
        </div>

        {loading ? (
          <span
            style={{
              fontSize: '11px',
              color: '#64748b',
              backgroundColor: '#f1f5f9',
              padding: '2px 8px',
              borderRadius: '12px',
            }}
          >
            Checking status...
          </span>
        ) : (
          <span
            style={{
              fontSize: '11px',
              fontWeight: 600,
              color: '#475569',
              backgroundColor: '#ffffff',
              border: '1px solid #cbd5e1',
              padding: '2px 8px',
              borderRadius: '12px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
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
            Not checked in today
          </span>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div
          style={{
            width: '100%',
            padding: '8px 12px',
            borderRadius: '6px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            fontSize: '12px',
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
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '10px',
            paddingTop: '2px',
          }}
        >
          <div
            style={{
              paddingTop: '12px',
              fontSize: '13px',
              color: '#475569',
              lineHeight: 1.4,
              maxWidth: '380px',
            }}
          >
            Scan the QR code displayed at the school entrance to confirm your child&apos;s arrival.
          </div>

          {/* QR Icon Badge */}
          <div
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '12px',
              backgroundColor: '#f0f9ff',
              border: '1px solid #bae6fd',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-roles-primary, #0284c7)',
              boxShadow: '0 2px 6px rgba(2, 132, 199, 0.08)',
              margin: '2px 0 2px',
            }}
            aria-hidden="true"
          >
            <svg
              width="28"
              height="28"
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

          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setError(null);
              setViewMode('SCANNING');
              startCamera();
            }}
            style={{
              width: '100%',
              maxWidth: '280px',
              padding: '10px 20px',
              fontSize: '14px',
              fontWeight: 700,
              backgroundColor: 'var(--color-roles-primary, #0284c7)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              cursor: loading ? 'default' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 1px 3px rgba(2, 132, 199, 0.2)',
              opacity: loading ? 0.7 : 1,
            }}
          >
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
              padding: '4px 8px',
              color: '#64748b',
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
                color: 'var(--color-roles-primary, #0284c7)',
              }}
            >
              Enter code instead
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
          }}
        >
          <div style={{ fontSize: '12px', color: '#475569', fontWeight: 500 }}>
            Point camera at the QR code displayed at the school gate
          </div>

          {/* Viewfinder frame */}
          <div
            style={{
              width: '100%',
              maxWidth: '280px',
              height: '240px',
              borderRadius: '8px',
              backgroundColor: '#0f172a',
              overflow: 'hidden',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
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
                border: '2px solid #38bdf8',
                borderRadius: '8px',
                pointerEvents: 'none',
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.45)',
              }}
            />
          </div>

          {cameraError && (
            <div
              style={{
                fontSize: '12px',
                color: '#991b1b',
                backgroundColor: '#fef2f2',
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px solid #fecaca',
                maxWidth: '280px',
                lineHeight: 1.4,
              }}
            >
              {cameraError}
            </div>
          )}

          {submitting && (
            <div style={{ fontSize: '13px', color: 'var(--color-roles-primary, #0284c7)', fontWeight: 600 }}>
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
                padding: '6px 16px',
                borderRadius: '6px',
                backgroundColor: '#ffffff',
                border: '1px solid #cbd5e1',
                color: '#475569',
                fontSize: '12px',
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
                color: '#64748b',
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
                  color: 'var(--color-roles-primary, #0284c7)',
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
              color: 'var(--color-roles-primary, #0284c7)',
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
              gap: '10px',
            }}
          >
            <label
              htmlFor={`gateCodeInput-${studentId}`}
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#475569',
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
                width: '180px',
                height: '42px',
                textAlign: 'center',
                fontSize: '22px',
                fontWeight: 700,
                letterSpacing: '0.25em',
                fontFamily: 'monospace',
                borderRadius: '6px',
                border: '2px solid var(--color-roles-outline-variant, #cbd5e1)',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />

            <button
              type="submit"
              disabled={submitting || manualCode.length !== 6}
              style={{
                width: '100%',
                maxWidth: '200px',
                padding: '9px 16px',
                fontSize: '13px',
                fontWeight: 700,
                backgroundColor: 'var(--color-roles-primary, #0284c7)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                cursor: submitting || manualCode.length !== 6 ? 'not-allowed' : 'pointer',
                opacity: submitting || manualCode.length !== 6 ? 0.6 : 1,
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
          borderTop: '1px solid #e2e8f0',
          paddingTop: '8px',
          fontSize: '11px',
          color: '#64748b',
          display: 'flex',
          alignItems: 'center',
          gap: '5px',
          justifyContent: 'center',
          textAlign: 'center',
        }}
      >
        <span>ℹ</span>
        <span>
          Arrival window: <strong>6:30 AM–10:00 AM on school mornings</strong>. Active on official school days.
        </span>
      </div>
    </div>
  );
}
