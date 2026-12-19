'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

interface StudentInfo {
  id: string;
  name: string;
  studentNumber?: string;
  className?: string;
}

interface ParentArrivalClientProps {
  students: StudentInfo[];
  parentEmail: string;
}

type ViewMode = 'IDLE' | 'SCANNING' | 'MANUAL';

function ArrivalContent({ students }: ParentArrivalClientProps) {
  const searchParams = useSearchParams();
  const requestedStudentId = searchParams.get('studentId');

  // Selected student (preserved across mode switches)
  const [selectedStudentId, setSelectedStudentId] = useState<string>(() => {
    if (requestedStudentId && students.some((s) => s.id === requestedStudentId)) {
      return requestedStudentId;
    }
    return students[0]?.id || '';
  });

  const selectedStudent = students.find((s) => s.id === selectedStudentId);

  // Status check for selected student
  const [statusLoading, setStatusLoading] = useState<boolean>(true);

  // View state: 'IDLE' (default primary view), 'SCANNING' (camera viewfinder), 'MANUAL' (secondary entry)
  const [viewMode, setViewMode] = useState<ViewMode>('IDLE');

  // Manual 6-digit code state
  const [manualCode, setManualCode] = useState<string>('');

  // Processing & result states
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationSuccess, setConfirmationSuccess] = useState<{
    message: string;
    isAlreadyConfirmed: boolean;
    timeFormatted: string;
    method: string;
    studentName: string;
  } | null>(null);

  // Camera scanner states
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<number | null>(null);

  // 1. Fetch current arrival status whenever selected student changes
  useEffect(() => {
    if (!selectedStudentId) return;

    let isMounted = true;
    setStatusLoading(true);
    setError(null);
    setConfirmationSuccess(null);
    setViewMode('IDLE');
    setManualCode('');

    async function checkStatus() {
      try {
        if (selectedStudentId === 'ALL' && students.length > 1) {
          const responses = await Promise.all(
            students.map((s) =>
              fetch(`/api/arrival/status?studentId=${encodeURIComponent(s.id)}`)
                .then((r) => (r.ok ? r.json() : null))
                .catch(() => null)
            )
          );
          if (!isMounted) return;
          const valid = responses.filter((d) => d && d.success);
          const allConfirmed =
            valid.length === students.length &&
            valid.every((d) => Boolean(d.confirmed && d.arrival));
          if (allConfirmed && valid[0]?.arrival) {
            setConfirmationSuccess({
              message: `All ${students.length} wards are already confirmed today.`,
              isAlreadyConfirmed: true,
              timeFormatted: valid[0].arrival.timeFormatted,
              method: valid[0].arrival.method === 'QR' ? 'Gate QR Code' : 'Manual Gate Code',
              studentName: `All ${students.length} Wards`,
            });
          }
          return;
        }

        const res = await fetch(`/api/arrival/status?studentId=${encodeURIComponent(selectedStudentId)}`);
        const data = await res.json();
        if (isMounted && data.success) {
          if (data.confirmed && data.arrival) {
            setConfirmationSuccess({
              message: `Arrival already confirmed today at ${data.arrival.timeFormatted}.`,
              isAlreadyConfirmed: true,
              timeFormatted: data.arrival.timeFormatted,
              method: data.arrival.method === 'QR' ? 'Gate QR Code' : 'Manual Gate Code',
              studentName: selectedStudent?.name || 'Child',
            });
          }
        }
      } catch {
        // Fallback gracefully
      } finally {
        if (isMounted) setStatusLoading(false);
      }
    }

    checkStatus();

    return () => {
      isMounted = false;
    };
  }, [selectedStudentId, selectedStudent?.name, students]);

  // 2. Camera scanner lifecycle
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

      // Begin barcode scanning loop if BarcodeDetector API is supported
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
                handleConfirmArrival(rawVal, 'QR');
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
          ? 'Camera permission was denied. Please allow camera access in your browser or enter the 6-digit gate code instead.'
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

  // When switching away from SCANNING, stop camera
  useEffect(() => {
    if (viewMode !== 'SCANNING') {
      stopCamera();
    }
  }, [viewMode]);

  // 3. Submit arrival confirmation
  const handleConfirmArrival = async (codeValue: string, arrivalMethod: 'QR' | 'MANUAL_CODE') => {
    if (!selectedStudentId) {
      setError('Please select a student.');
      return;
    }

    const cleanCode = codeValue.trim();
    if (!cleanCode) {
      setError('Please enter or scan the arrival code.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const isBatch = selectedStudentId === 'ALL' && students.length > 1;
      const res = await fetch('/api/arrival/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isBatch
            ? {
                studentIds: students.map((s) => s.id),
                code: cleanCode,
                method: arrivalMethod,
              }
            : {
                studentId: selectedStudentId,
                code: cleanCode,
                method: arrivalMethod,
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

      setConfirmationSuccess({
        message: data.message || 'Arrival confirmed successfully.',
        isAlreadyConfirmed: Boolean(data.isAlreadyConfirmed),
        timeFormatted: recordedTime,
        method: arrivalMethod === 'QR' ? 'Gate QR Code' : 'Manual Gate Code',
        studentName: isBatch ? `All ${students.length} Wards` : selectedStudent?.name || 'Child',
      });
      setManualCode('');
      setViewMode('IDLE');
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

  if (students.length === 0) {
    return (
      <div
        style={{
          padding: '32px 24px',
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          alignItems: 'center',
        }}
      >
        <div style={{ fontSize: '36px' }}>👨‍👩‍👧‍👦</div>
        <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>
          No Linked Children Found
        </h2>
        <p style={{ margin: 0, fontSize: '14px', color: '#64748b', maxWidth: '420px', lineHeight: 1.5 }}>
          You must be linked to an active student before confirming school arrival. Please request a student link from your records page.
        </p>
        <Link
          href="/records"
          style={{
            padding: '10px 20px',
            borderRadius: '6px',
            backgroundColor: 'var(--color-roles-primary, #0284c7)',
            color: '#ffffff',
            fontWeight: 600,
            fontSize: '14px',
            textDecoration: 'none',
          }}
        >
          Go to My Records →
        </Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Page Header */}
      <div>
        <div style={{ marginBottom: '8px' }}>
          <Link
            href="/ask"
            style={{
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--color-roles-primary, #0284c7)',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            ← Back to Dashboard
          </Link>
        </div>
        <h1
          style={{
            margin: 0,
            fontSize: '22px',
            fontWeight: 700,
            color: 'var(--color-roles-on-background, #0f172a)',
          }}
        >
          Confirm Gate Arrival
        </h1>
        <p style={{ margin: '4px 0 0 0', fontSize: '14px', color: '#64748b' }}>
          Confirm morning arrival at the school gate for your child.
        </p>
      </div>

      {/* Child Selector Tabs (only shown if parent is linked to multiple children) */}
      {students.length > 1 && (
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            padding: '14px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <label style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Select Child Arriving:
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              onClick={() => {
                setSelectedStudentId('ALL');
                stopCamera();
              }}
              style={{
                padding: '8px 16px',
                borderRadius: '6px',
                border:
                  selectedStudentId === 'ALL'
                    ? '2px solid var(--color-roles-primary, #0284c7)'
                    : '1px solid #cbd5e1',
                backgroundColor: selectedStudentId === 'ALL' ? '#f0f9ff' : '#ffffff',
                color: selectedStudentId === 'ALL' ? '#0369a1' : '#334155',
                fontWeight: selectedStudentId === 'ALL' ? 700 : 500,
                fontSize: '13px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <span>All {students.length} Wards (At Once)</span>
            </button>
            {students.map((st) => {
              const isSelected = st.id === selectedStudentId;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setSelectedStudentId(st.id);
                    stopCamera();
                  }}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '6px',
                    border: isSelected ? '2px solid var(--color-roles-primary, #0284c7)' : '1px solid #cbd5e1',
                    backgroundColor: isSelected ? '#f0f9ff' : '#ffffff',
                    color: isSelected ? '#0369a1' : '#334155',
                    fontWeight: isSelected ? 700 : 500,
                    fontSize: '13px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span>{st.name}</span>
                  {st.className && (
                    <span style={{ fontSize: '11px', color: '#64748b' }}>({st.className})</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Confirmation Success Card (When already confirmed or just confirmed) */}
      {confirmationSuccess ? (
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '2px solid #22c55e',
            boxShadow: '0 4px 12px rgba(34, 197, 94, 0.1)',
            padding: '32px 24px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: '#f0fdf4',
              border: '2px solid #86efac',
              color: '#16a34a',
              fontSize: '28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
            }}
          >
            ✓
          </div>

          <div>
            <h2
              style={{
                margin: '0 0 4px 0',
                fontSize: '20px',
                fontWeight: 700,
                color: '#15803d',
              }}
            >
              {confirmationSuccess.isAlreadyConfirmed
                ? 'Arrival Already Confirmed Today'
                : 'Morning Arrival Confirmed!'}
            </h2>
            <p style={{ margin: 0, fontSize: '14px', color: '#475569' }}>
              {confirmationSuccess.message}
            </p>
          </div>

          {/* Details badge */}
          <div
            style={{
              backgroundColor: '#f8fafc',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              padding: '12px 20px',
              width: '100%',
              maxWidth: '380px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              fontSize: '13px',
              textAlign: 'left',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Student:</span>
              <span style={{ fontWeight: 600 }}>{confirmationSuccess.studentName}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Recorded Time:</span>
              <span style={{ fontWeight: 600 }}>{confirmationSuccess.timeFormatted}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Confirmation Method:</span>
              <span style={{ fontWeight: 600 }}>{confirmationSuccess.method}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Official Attendance:</span>
              <span style={{ fontWeight: 600, color: '#16a34a' }}>PRESENT</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <Link
              href="/ask"
              style={{
                padding: '10px 24px',
                backgroundColor: 'var(--color-roles-primary, #0284c7)',
                color: '#ffffff',
                borderRadius: '6px',
                fontWeight: 600,
                fontSize: '14px',
                textDecoration: 'none',
              }}
            >
              Return to Dashboard
            </Link>

            {students.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setConfirmationSuccess(null);
                  setError(null);
                  setViewMode('IDLE');
                }}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#ffffff',
                  border: '1px solid #cbd5e1',
                  color: '#334155',
                  borderRadius: '6px',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer',
                }}
              >
                Confirm Another Child
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Main Arrival Confirmation Card */
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
            padding: '32px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '20px',
          }}
        >
          {/* Error Banner */}
          {error && (
            <div
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '6px',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#991b1b',
                fontSize: '13px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                textAlign: 'left',
                boxSizing: 'border-box',
              }}
            >
              <span>⚠</span>
              <span>{error}</span>
            </div>
          )}

          {/* 1. Student Identity & Status Section */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
            <h2
              style={{
                margin: 0,
                fontSize: '22px',
                fontWeight: 700,
                color: 'var(--color-roles-on-background, #0f172a)',
              }}
            >
              {selectedStudent?.name}
            </h2>

            {selectedStudent && (
              <div style={{ fontSize: '13px', color: '#64748b' }}>
                {selectedStudent.className ? `${selectedStudent.className} · ` : ''}
                {selectedStudent.studentNumber ? `Student ID: ${selectedStudent.studentNumber}` : ''}
              </div>
            )}

            {/* Arrival Status Badge */}
            <div style={{ marginTop: '4px' }}>
              {statusLoading ? (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '3px 10px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: 600,
                    backgroundColor: '#f1f5f9',
                    border: '1px solid #e2e8f0',
                    color: '#64748b',
                  }}
                >
                  Checking status...
                </span>
              ) : (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '3px 12px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: 600,
                    backgroundColor: '#f1f5f9',
                    border: '1px solid #e2e8f0',
                    color: '#475569',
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
          </div>

          {/* VIEW MODE 1: IDLE / PRIMARY VIEW (Default) */}
          {viewMode === 'IDLE' && (
            <div
              style={{
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '16px',
                marginTop: '8px',
              }}
            >
              {/* Subtle QR Visual Cue */}
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '16px',
                  backgroundColor: '#f0f9ff',
                  border: '1px solid #bae6fd',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-roles-primary, #0284c7)',
                }}
              >
                <svg
                  width="32"
                  height="32"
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
              </div>

              {/* Brief Instruction */}
              <p
                style={{
                  margin: 0,
                  fontSize: '14px',
                  color: '#475569',
                  maxWidth: '380px',
                  lineHeight: 1.5,
                }}
              >
                Scan the QR code displayed at the school entrance to confirm your child&apos;s arrival.
              </p>

              {/* Prominent Primary Action: Open QR Scanner */}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setViewMode('SCANNING');
                  startCamera();
                }}
                style={{
                  width: '100%',
                  maxWidth: '320px',
                  padding: '14px 24px',
                  fontSize: '15px',
                  fontWeight: 700,
                  backgroundColor: 'var(--color-roles-primary, #0284c7)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  boxShadow: '0 2px 6px rgba(2, 132, 199, 0.25)',
                  transition: 'background-color 0.15s ease',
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
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
                <span>Open QR Scanner</span>
              </button>

              {/* Secondary Manual Entry: Subtle text link directly beneath */}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setViewMode('MANUAL');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '6px 12px',
                  color: '#64748b',
                  fontSize: '13px',
                  cursor: 'pointer',
                  marginTop: '2px',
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

          {/* VIEW MODE 2: ACTIVE QR CAMERA SCANNING */}
          {viewMode === 'SCANNING' && (
            <div
              style={{
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '16px',
              }}
            >
              <p style={{ margin: 0, fontSize: '14px', color: '#475569' }}>
                Point your camera at the QR code displayed at the school gate.
              </p>

              {/* Viewfinder Frame */}
              <div
                style={{
                  width: '100%',
                  maxWidth: '320px',
                  height: '280px',
                  borderRadius: '12px',
                  backgroundColor: '#0f172a',
                  overflow: 'hidden',
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)',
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

                {/* Viewfinder reticle overlay */}
                <div
                  style={{
                    position: 'absolute',
                    width: '200px',
                    height: '200px',
                    border: '2px solid #38bdf8',
                    borderRadius: '10px',
                    pointerEvents: 'none',
                    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.45)',
                  }}
                />
              </div>

              {/* Camera Error Message */}
              {cameraError && (
                <div
                  style={{
                    fontSize: '13px',
                    color: '#991b1b',
                    backgroundColor: '#fef2f2',
                    padding: '10px 14px',
                    borderRadius: '6px',
                    border: '1px solid #fecaca',
                    maxWidth: '360px',
                    lineHeight: 1.4,
                  }}
                >
                  {cameraError}
                </div>
              )}

              {/* Submitting indicator */}
              {submitting && (
                <div style={{ fontSize: '14px', color: 'var(--color-roles-primary, #0284c7)', fontWeight: 600 }}>
                  Verifying gate QR code with school...
                </div>
              )}

              {/* Action Buttons: Cancel Scanning & Switch to Manual */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', width: '100%' }}>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setViewMode('IDLE');
                    setError(null);
                  }}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '6px',
                    backgroundColor: '#ffffff',
                    border: '1px solid #cbd5e1',
                    color: '#475569',
                    fontSize: '13px',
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
                    padding: '4px 8px',
                    color: '#64748b',
                    fontSize: '13px',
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

          {/* VIEW MODE 3: SECONDARY MANUAL SIX-DIGIT ENTRY */}
          {viewMode === 'MANUAL' && (
            <div
              style={{
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '16px',
              }}
            >
              {/* Return to QR scanning without losing child */}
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
                  padding: '4px 8px',
                  color: 'var(--color-roles-primary, #0284c7)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                ← Return to QR Scanner
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleConfirmArrival(manualCode, 'MANUAL_CODE');
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '16px',
                }}
              >
                <div>
                  <label
                    htmlFor="gateCodeInput"
                    style={{
                      display: 'block',
                      fontSize: '14px',
                      fontWeight: 600,
                      color: '#334155',
                      marginBottom: '4px',
                    }}
                  >
                    Enter 6-Digit Gate Code
                  </label>
                  <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
                    Shown at the school entrance (e.g. 482910)
                  </p>
                </div>

                <input
                  id="gateCodeInput"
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
                    width: '240px',
                    height: '52px',
                    textAlign: 'center',
                    fontSize: '26px',
                    fontWeight: 700,
                    letterSpacing: '0.25em',
                    fontFamily: 'monospace',
                    borderRadius: '8px',
                    border: '2px solid var(--color-roles-outline-variant, #cbd5e1)',
                    backgroundColor: '#f8fafc',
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
                    maxWidth: '280px',
                    padding: '12px 24px',
                    fontSize: '14px',
                    fontWeight: 700,
                    backgroundColor: 'var(--color-roles-primary, #0284c7)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: submitting || manualCode.length !== 6 ? 'not-allowed' : 'pointer',
                    opacity: submitting || manualCode.length !== 6 ? 0.6 : 1,
                    boxShadow: '0 2px 4px rgba(2, 132, 199, 0.2)',
                  }}
                >
                  {submitting ? 'Verifying Code...' : 'Confirm Arrival'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Supporting Arrival Window Info (Subtle, uncluttered) */}
      <div
        style={{
          padding: '12px 16px',
          borderRadius: '8px',
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          fontSize: '12px',
          color: '#64748b',
          lineHeight: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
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

export function ParentArrivalClient(props: ParentArrivalClientProps) {
  return (
    <Suspense
      fallback={
        <div style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
          Loading arrival portal...
        </div>
      }
    >
      <ArrivalContent {...props} />
    </Suspense>
  );
}
