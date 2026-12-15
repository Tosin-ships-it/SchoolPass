'use client';

import React, { useEffect, useRef, useState, useTransition } from 'react';
import { createIndividualChargeAction } from './actions';
import type { FeeAssignmentStudentPreview } from '@/lib/payments/templates';

interface IndividualChargeFormProps {
  students: FeeAssignmentStudentPreview[];
  sessions: string[];
  disabled?: boolean;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '10px 12px',
  borderRadius: '6px',
  border: '1px solid var(--color-roles-outline-color)',
  backgroundColor: 'var(--color-roles-surface)',
  color: 'var(--color-roles-on-surface)',
  fontFamily: 'var(--typography-body-medium-fontfamily)',
  fontSize: '14px',
};

const labelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
  fontSize: '13px',
  fontWeight: 600,
  color: 'var(--color-roles-on-surface)',
};

export function IndividualChargeForm({
  students,
  sessions,
  disabled,
}: IndividualChargeFormProps) {
  const [studentId, setStudentId] = useState(students[0]?.id ?? '');
  const [studentSearch, setStudentSearch] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [termId, setTermId] = useState(sessions[0] ? `${sessions[0]}-T1` : '');
  const [note, setNote] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const termOptions = Array.from(
    new Set(sessions.flatMap((session) => [`${session}-T1`, `${session}-T2`, `${session}-T3`]))
  );
  const selectedStudent = students.find((student) => student.id === studentId);
  const isDisabled = Boolean(disabled) || students.length === 0;

  const normalizedQuery = studentSearch.trim().toLowerCase();
  const filteredStudents = students.filter((student) => {
    if (!normalizedQuery) return true;
    return (
      student.name.toLowerCase().includes(normalizedQuery) ||
      student.studentNumber.toLowerCase().includes(normalizedQuery) ||
      student.className.toLowerCase().includes(normalizedQuery)
    );
  });

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isDisabled) return;

    setMessage(null);
    setFieldErrors({});

    startTransition(async () => {
      try {
        const response = await createIndividualChargeAction(studentId, {
          title,
          amount,
          termId,
          note: note.trim() ? note : undefined,
        });

        if (!response.success) {
          setMessage({
            type: 'error',
            text: response.error ?? 'The individual charge could not be created.',
          });
          setFieldErrors(response.fieldErrors ?? {});
          return;
        }

        setMessage({
          type: 'success',
          text: 'Individual charge posted. The fee history now includes this new entry.',
        });
        setTitle('');
        setAmount('');
        setNote('');
      } catch {
        setMessage({
          type: 'error',
          text: 'The individual charge could not be created. Please try again.',
        });
      }
    });
  }

  return (
    <section
      aria-labelledby="individual-charge-title"
      style={{
        backgroundColor: 'var(--color-roles-surface)',
        border: '1px solid var(--color-roles-outline-color)',
        boxShadow: 'var(--effect-soft-shadow)',
        borderRadius: '8px',
        padding: '22px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
    >
      <div>
        <h2
          id="individual-charge-title"
          style={{ margin: '0 0 6px 0', fontSize: '18px', color: 'var(--color-roles-on-surface)' }}
        >
          Individual Student Charge
        </h2>
        <p
          style={{
            margin: 0,
            fontSize: '13px',
            color: 'var(--color-roles-on-surface-variant)',
            lineHeight: 1.5,
          }}
        >
          Use this for a one-off charge for a single active student. Corrections are posted as
          new entries and do not alter existing fee history.
        </p>
      </div>

      {students.length === 0 && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: '8px',
            border: '1px solid var(--color-roles-outline-color)',
            backgroundColor: 'var(--color-roles-background)',
            fontSize: '13px',
            color: 'var(--color-roles-on-surface-variant)',
          }}
        >
          No active students are available for individual assignment.
        </div>
      )}

      {message && (
        <div
          role="status"
          style={{
            padding: '12px 14px',
            borderRadius: '8px',
            border: `1px solid ${
              message.type === 'success'
                ? 'var(--color-roles-primary)'
                : 'var(--color-roles-error)'
            }`,
            backgroundColor:
              message.type === 'success'
                ? 'rgba(46, 125, 50, 0.08)'
                : 'rgba(179, 38, 30, 0.08)',
            color:
              message.type === 'success'
                ? 'var(--color-roles-primary)'
                : 'var(--color-roles-error)',
            fontSize: '13px',
          }}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '14px',
          }}
        >
          <div ref={pickerRef} style={{ ...labelStyle, gridColumn: '1 / -1', position: 'relative' }}>
            <label
              htmlFor="individual-charge-student-search"
              style={{
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--color-roles-on-surface)',
              }}
            >
              Student
            </label>

            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '12px',
                  color: 'var(--color-roles-on-surface-variant)',
                  pointerEvents: 'none',
                }}
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="individual-charge-student-search"
                type="text"
                role="combobox"
                aria-expanded={dropdownOpen}
                aria-controls="individual-charge-student-listbox"
                aria-autocomplete="list"
                value={
                  dropdownOpen
                    ? studentSearch
                    : selectedStudent
                      ? `${selectedStudent.name} — ${selectedStudent.studentNumber} (${selectedStudent.className})`
                      : studentSearch
                }
                onFocus={() => {
                  if (!isPending && !isDisabled) {
                    setStudentSearch('');
                    setDropdownOpen(true);
                  }
                }}
                onChange={(event) => {
                  setStudentSearch(event.target.value);
                  if (!dropdownOpen) setDropdownOpen(true);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    setDropdownOpen(false);
                  }
                }}
                placeholder="Search student by name, student number, or class..."
                disabled={isPending || isDisabled}
                style={{
                  ...inputStyle,
                  paddingLeft: '36px',
                  paddingRight: '40px',
                }}
              />
              <button
                type="button"
                aria-label={dropdownOpen ? 'Close student list' : 'Open student list'}
                disabled={isPending || isDisabled}
                onClick={() => {
                  if (dropdownOpen) {
                    setDropdownOpen(false);
                  } else {
                    setStudentSearch('');
                    setDropdownOpen(true);
                  }
                }}
                style={{
                  position: 'absolute',
                  right: '10px',
                  width: '24px',
                  height: '24px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--color-roles-on-surface-variant)',
                  cursor: isPending || isDisabled ? 'not-allowed' : 'pointer',
                  padding: 0,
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
                  <polyline points={dropdownOpen ? '18 15 12 9 6 15' : '6 9 12 15 18 9'} />
                </svg>
              </button>
            </div>

            {dropdownOpen && !isDisabled && (
              <div
                id="individual-charge-student-listbox"
                role="listbox"
                aria-label="Matching students"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 4px)',
                  left: 0,
                  right: 0,
                  zIndex: 20,
                  maxHeight: '240px',
                  overflowY: 'auto',
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '8px',
                  boxShadow: 'var(--effect-soft-shadow)',
                  padding: '4px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                }}
              >
                {filteredStudents.length === 0 ? (
                  <div
                    style={{
                      padding: '12px',
                      fontSize: '13px',
                      fontWeight: 400,
                      color: 'var(--color-roles-on-surface-variant)',
                      textAlign: 'center',
                    }}
                  >
                    No student matches &ldquo;{studentSearch}&rdquo;.
                  </div>
                ) : (
                  filteredStudents.map((student) => {
                    const isSelected = student.id === studentId;
                    return (
                      <button
                        key={student.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setStudentId(student.id);
                          setStudentSearch('');
                          setDropdownOpen(false);
                        }}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '9px 12px',
                          borderRadius: '6px',
                          border: 'none',
                          backgroundColor: isSelected
                            ? 'rgba(46, 125, 50, 0.1)'
                            : 'transparent',
                          color: 'var(--color-roles-on-surface)',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '10px',
                          fontSize: '13.5px',
                        }}
                      >
                        <span style={{ fontWeight: isSelected ? 700 : 600 }}>
                          {student.name}
                        </span>
                        <span
                          style={{
                            fontSize: '12px',
                            fontWeight: 500,
                            color: 'var(--color-roles-on-surface-variant)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {student.studentNumber} &middot; {student.className}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {selectedStudent && (
              <span style={{ fontWeight: 400, fontSize: '12px', color: 'var(--color-roles-on-surface-variant)' }}>
                Selected class: {selectedStudent.className}
              </span>
            )}
            {fieldErrors.studentId && (
              <span style={{ color: 'var(--color-roles-error)' }}>{fieldErrors.studentId}</span>
            )}
          </div>

          <label style={labelStyle}>
            Fee title
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Uniform levy"
              disabled={isPending || isDisabled}
              style={inputStyle}
            />
            {fieldErrors.title && (
              <span style={{ color: 'var(--color-roles-error)' }}>{fieldErrors.title}</span>
            )}
          </label>

          <label style={labelStyle}>
            Amount (NGN)
            <input
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="5000.00"
              inputMode="decimal"
              disabled={isPending || isDisabled}
              style={inputStyle}
            />
            {fieldErrors.amount && (
              <span style={{ color: 'var(--color-roles-error)' }}>{fieldErrors.amount}</span>
            )}
          </label>

          <label style={labelStyle}>
            Term ID
            <input
              list="individual-charge-terms"
              value={termId}
              onChange={(event) => setTermId(event.target.value)}
              placeholder="2026/2027-T1"
              disabled={isPending || isDisabled}
              style={inputStyle}
            />
            <datalist id="individual-charge-terms">
              {termOptions.map((option) => (
                <option key={option} value={option} />
              ))}
            </datalist>
            {fieldErrors.termId && (
              <span style={{ color: 'var(--color-roles-error)' }}>{fieldErrors.termId}</span>
            )}
          </label>

          <label style={{ ...labelStyle, gridColumn: '1 / -1' }}>
            Note (optional)
            <input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Short explanation for staff records"
              disabled={isPending || isDisabled}
              style={inputStyle}
            />
            {fieldErrors.note && (
              <span style={{ color: 'var(--color-roles-error)' }}>{fieldErrors.note}</span>
            )}
          </label>
        </div>

        <div>
          <button
            type="submit"
            disabled={isPending || isDisabled}
            style={{
              padding: '10px 18px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: 'var(--color-roles-primary)',
              color: 'var(--color-roles-on-primary)',
              fontWeight: 700,
              fontSize: '13px',
              cursor: isPending || isDisabled ? 'not-allowed' : 'pointer',
              opacity: isPending || isDisabled ? 0.6 : 1,
            }}
          >
            {isPending ? 'Posting charge...' : 'Post Individual Charge'}
          </button>
        </div>
      </form>
    </section>
  );
}
