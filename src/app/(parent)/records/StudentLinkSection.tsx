'use client';

import React, { useState } from 'react';
import type { StudentLinkRequestRecord, ParentStudentLink } from '@/lib/auth';
import { determineRecordsLinkState } from '@/lib/auth/dashboard';

interface Props {
  initialRequests: StudentLinkRequestRecord[];
  initialActiveLinks: ParentStudentLink[];
}

export function StudentLinkSection({ initialRequests, initialActiveLinks }: Props) {
  const [studentNumber, setStudentNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [requests, setRequests] = useState<StudentLinkRequestRecord[]>(initialRequests);
  const [activeLinks, setActiveLinks] = useState<ParentStudentLink[]>(initialActiveLinks);

  const { formTitle, hasPending, pendingRequests } = determineRecordsLinkState(
    activeLinks.length,
    requests
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const trimmed = studentNumber.trim().toUpperCase();
    if (!trimmed) {
      setError('Please enter your child\'s Student Number.');
      document.getElementById('student-number-input')?.focus();
      return;
    }

    // Client-side guard against duplicate pending request
    const isAlreadyPending = pendingRequests.some(
      r => r.studentNumber.toUpperCase() === trimmed
    );
    if (isAlreadyPending) {
      setError('A link request for this student is already pending staff approval.');
      setTimeout(() => {
        document.getElementById('student-number-link-error')?.focus();
      }, 50);
      return;
    }

    // Client-side guard against duplicate active link
    const isAlreadyLinked = activeLinks.some(
      l => l.studentNumber && l.studentNumber.toUpperCase() === trimmed
    );
    if (isAlreadyLinked) {
      setError('You are already linked to this student.');
      setTimeout(() => {
        document.getElementById('student-number-link-error')?.focus();
      }, 50);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/records/link-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentNumber: trimmed }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to submit link request.');
        setTimeout(() => {
          document.getElementById('student-number-link-error')?.focus();
        }, 50);
      } else {
        setSuccessMessage(
          `Request submitted for ${data.studentName || 'student'}. Awaiting school staff verification.`
        );
        setStudentNumber('');

        // Refresh requests list
        const refreshRes = await fetch('/api/records/link-requests');
        if (refreshRes.ok) {
          const refreshData = await refreshRes.json();
          if (refreshData.requests) setRequests(refreshData.requests);
          if (refreshData.activeLinks) setActiveLinks(refreshData.activeLinks);
        }
      }
    } catch {
      setError('Something went wrong. Please check your connection and try again.');
      setTimeout(() => {
        document.getElementById('student-number-link-error')?.focus();
      }, 50);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* 1. Linked Children */}
      {activeLinks.length > 0 && (
        <section
          aria-labelledby="linked-children-heading"
          style={{
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-color)',
            boxShadow: 'var(--effect-soft-shadow)',
            borderRadius: '10px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <h2
              id="linked-children-heading"
              style={{
                fontFamily: 'var(--typography-title-medium-fontfamily)',
                fontSize: 'var(--typography-title-medium-fontsize)',
                fontWeight: 700,
                color: 'var(--color-roles-on-surface)',
                margin: 0,
              }}
            >
              Linked Children
            </h2>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              {activeLinks.length} verified
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '10px',
            }}
          >
            {activeLinks.map((link) => (
              <div
                key={link.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 14px',
                  backgroundColor: 'var(--color-roles-background)',
                  borderRadius: '8px',
                  border: '1px solid var(--color-roles-outline-variant)',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '14px',
                      fontWeight: 700,
                      color: 'var(--color-roles-on-surface)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {link.studentName}
                  </div>
                  <div
                    style={{
                      fontSize: '12.5px',
                      color: 'var(--color-roles-on-surface-variant)',
                      marginTop: '2px',
                    }}
                  >
                    {link.studentNumber || 'Assigned'} &middot; {link.className || 'Active'}
                  </div>
                </div>
                <span
                  style={{
                    padding: '3px 10px',
                    borderRadius: '999px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    backgroundColor: 'rgba(46, 125, 50, 0.1)',
                    color: 'var(--color-roles-primary)',
                    flexShrink: 0,
                  }}
                >
                  Verified
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 2. Link Another Child / Link Your Child */}
      <section
        aria-labelledby="link-child-heading"
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          boxShadow: 'var(--effect-soft-shadow)',
          borderRadius: '10px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div>
          <h2
            id="link-child-heading"
            style={{
              fontFamily: 'var(--typography-title-medium-fontfamily)',
              fontSize: 'var(--typography-title-medium-fontsize)',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface)',
              margin: '0 0 4px 0',
            }}
          >
            {formTitle}
          </h2>
          <p
            style={{
              fontFamily: 'var(--typography-body-medium-fontfamily)',
              fontSize: '13px',
              color: 'var(--color-roles-on-surface-variant)',
              margin: 0,
              lineHeight: 1.45,
            }}
          >
            {hasPending
              ? 'Enter another child\u2019s Student Number below for staff verification.'
              : activeLinks.length > 0
                ? 'Enter another child\u2019s Student Number (e.g. SP-2026-0002) for staff verification.'
                : 'Enter your child\u2019s Student Number (e.g. SP-2026-0001) for staff verification.'}
          </p>
        </div>

        {error && (
          <div
            id="student-number-link-error"
            role="alert"
            aria-live="assertive"
            tabIndex={-1}
            style={{
              padding: '10px 14px',
              borderRadius: '6px',
              fontSize: '13.5px',
              backgroundColor: 'rgba(211, 47, 47, 0.1)',
              color: 'var(--color-roles-error)',
              border: '1px solid var(--color-roles-error)',
            }}
          >
            {error}
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            aria-live="polite"
            style={{
              padding: '10px 14px',
              borderRadius: '6px',
              fontSize: '13.5px',
              backgroundColor: 'rgba(46, 125, 50, 0.1)',
              color: 'var(--color-roles-primary)',
              border: '1px solid var(--color-roles-primary)',
            }}
          >
            {successMessage}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px',
            alignItems: 'flex-end',
          }}
        >
          <div style={{ flex: '1 1 240px', minWidth: 0 }}>
            <label
              htmlFor="student-number-input"
              style={{
                display: 'block',
                fontSize: '12.5px',
                fontWeight: 600,
                color: 'var(--color-roles-on-surface)',
                marginBottom: '6px',
              }}
            >
              Student Number{' '}
              <span aria-hidden="true" style={{ color: 'var(--color-roles-error)', fontWeight: 'bold' }}>
                *
              </span>
            </label>
            <input
              id="student-number-input"
              type="text"
              value={studentNumber}
              onChange={(e) => setStudentNumber(e.target.value)}
              placeholder="e.g. SP-2026-0001"
              required
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'student-number-link-error' : undefined}
              autoCapitalize="characters"
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                border: error
                  ? '1px solid var(--color-roles-error)'
                  : '1px solid var(--color-roles-outline-color)',
                backgroundColor: 'var(--color-roles-background)',
                color: 'var(--color-roles-on-surface)',
                fontSize: '14px',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            aria-busy={loading ? 'true' : undefined}
            style={{
              flex: '0 0 auto',
              padding: '10px 18px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'var(--color-roles-primary)',
              color: 'var(--color-roles-on-primary)',
              fontSize: '13.5px',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {loading ? 'Submitting...' : 'Submit Link Request'}
          </button>
        </form>
      </section>

      {/* 3. Your Link Requests */}
      {requests.length > 0 && (
        <section
          aria-labelledby="link-requests-heading"
          style={{
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-color)',
            boxShadow: 'var(--effect-soft-shadow)',
            borderRadius: '10px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <h2
              id="link-requests-heading"
              style={{
                fontFamily: 'var(--typography-title-medium-fontfamily)',
                fontSize: 'var(--typography-title-medium-fontsize)',
                fontWeight: 700,
                color: 'var(--color-roles-on-surface)',
                margin: 0,
              }}
            >
              Your Link Requests
            </h2>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              {requests.length} total
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {requests.map((req) => {
              const isPending = req.status === 'PENDING';
              const isApproved = req.status === 'APPROVED';
              return (
                <div
                  key={req.id}
                  style={{
                    padding: '11px 14px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-roles-outline-variant)',
                    backgroundColor: 'var(--color-roles-background)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 700,
                        color: 'var(--color-roles-on-surface)',
                      }}
                    >
                      {req.studentName}{' '}
                      <span
                        style={{
                          fontWeight: 500,
                          color: 'var(--color-roles-on-surface-variant)',
                        }}
                      >
                        ({req.studentNumber})
                      </span>
                    </span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: '76px',
                        padding: '3px 9px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 700,
                        backgroundColor: isPending
                          ? 'rgba(230, 81, 0, 0.1)'
                          : isApproved
                            ? 'rgba(46, 125, 50, 0.1)'
                            : 'rgba(211, 47, 47, 0.1)',
                        color: isPending
                          ? '#E65100'
                          : isApproved
                            ? 'var(--color-roles-primary)'
                            : 'var(--color-roles-error)',
                      }}
                    >
                      {req.status}
                    </span>
                  </div>

                  <div
                    style={{
                      fontSize: '12px',
                      color: 'var(--color-roles-on-surface-variant)',
                    }}
                  >
                    {req.studentClass} &middot; Requested{' '}
                    {new Date(req.createdAt).toLocaleDateString()}
                    {isPending ? ' · Awaiting staff verification' : ''}
                  </div>

                  {req.rejectionReason && (
                    <div
                      style={{
                        fontSize: '12px',
                        color: 'var(--color-roles-error)',
                        marginTop: '2px',
                      }}
                    >
                      Note: {req.rejectionReason}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
