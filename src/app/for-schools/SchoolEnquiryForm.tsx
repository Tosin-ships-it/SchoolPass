'use client';

import React, { useEffect, useState } from 'react';
import { useEnquiryWatcherReaction } from './EnquiryWatcherMascot';

const ROLE_OPTIONS = [
  'School Owner / Proprietor',
  'Principal / Head of School',
  'School Administrator',
  'Front Desk / Bursar',
  'Other',
];

const STUDENT_COUNT_OPTIONS = [
  'Under 100 students',
  '100 - 300 students',
  '300 - 700 students',
  '700+ students',
];

type EnquiryField = 'schoolName' | 'contactName' | 'email' | 'phone' | 'notes';
type FieldErrors = Partial<Record<EnquiryField, string>>;

function validateField(field: EnquiryField, value: string): string | undefined {
  const trimmed = value.trim();

  switch (field) {
    case 'schoolName': {
      if (!trimmed) return 'Enter your school name.';
      const letters = trimmed.match(/[a-zA-Z]/g) ?? [];
      if (trimmed.length < 3 || letters.length < 2) {
        return 'Enter a valid school name (at least 3 characters).';
      }
      return undefined;
    }
    case 'contactName': {
      if (!trimmed) return 'Enter your full name.';
      if (!/^[a-zA-Z\s.'-]+$/.test(trimmed)) {
        return 'Name may only contain letters, spaces, hyphens, or apostrophes.';
      }
      const parts = trimmed.split(/\s+/).filter(Boolean);
      if (parts.length < 2 || parts.some((p) => p.replace(/[^a-zA-Z]/g, '').length < 2)) {
        return 'Enter your first and last name (at least 2 letters each).';
      }
      return undefined;
    }
    case 'email': {
      if (!trimmed) return 'Enter your email address.';
      if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(trimmed)) {
        return 'Enter a valid email address (e.g. name@school.edu.ng).';
      }
      return undefined;
    }
    case 'phone': {
      if (!trimmed) return 'Enter your phone or WhatsApp number.';
      if (!/^[+\d\s()-]+$/.test(trimmed)) {
        return 'Phone number may only contain digits, +, spaces, hyphens, or parentheses.';
      }
      const digits = trimmed.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 15) {
        return 'Enter a valid phone or WhatsApp number (10 to 15 digits).';
      }
      return undefined;
    }
    case 'notes': {
      if (trimmed.length > 1500) {
        return 'Notes cannot exceed 1500 characters.';
      }
      return undefined;
    }
  }
}

export function SchoolEnquiryForm() {
  const [schoolName, setSchoolName] = useState('');
  const [contactName, setContactName] = useState('');
  const [role, setRole] = useState(ROLE_OPTIONS[0]);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [studentCount, setStudentCount] = useState(STUDENT_COUNT_OPTIONS[1]);
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { reportFormIssue } = useEnquiryWatcherReaction();

  const hasAnyError =
    Object.values(fieldErrors).some(Boolean) || Boolean(error);

  useEffect(() => {
    reportFormIssue(hasAnyError);
  }, [hasAnyError, reportFormIssue]);

  const handleBlur = (field: EnquiryField, value: string) => {
    const err = validateField(field, value);
    setFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handleFieldChange = (
    field: EnquiryField,
    value: string,
    setter: (v: string) => void
  ) => {
    setter(value);
    if (fieldErrors[field]) {
      const err = validateField(field, value);
      setFieldErrors((prev) => ({ ...prev, [field]: err }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const nextErrors: FieldErrors = {
      schoolName: validateField('schoolName', schoolName),
      contactName: validateField('contactName', contactName),
      email: validateField('email', email),
      phone: validateField('phone', phone),
      notes: validateField('notes', notes),
    };

    const hasErrors = Object.values(nextErrors).some(Boolean);
    if (hasErrors) {
      setFieldErrors(nextErrors);
      const firstInvalidKey = (Object.keys(nextErrors) as EnquiryField[]).find(
        (key) => nextErrors[key]
      );
      const inputIdMap: Record<EnquiryField, string> = {
        schoolName: 'enquiry-school-name',
        contactName: 'enquiry-contact-name',
        email: 'enquiry-email',
        phone: 'enquiry-phone',
        notes: 'enquiry-notes',
      };
      if (firstInvalidKey) {
        document.getElementById(inputIdMap[firstInvalidKey])?.focus();
      }
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch('/api/school-enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolName: schoolName.trim(),
          contactName: contactName.trim(),
          role,
          email: email.trim(),
          phone: phone.trim(),
          studentCount,
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (data?.fieldErrors && typeof data.fieldErrors === 'object') {
          setFieldErrors(data.fieldErrors as FieldErrors);
        }
        setError(data?.error || 'Unable to send your enquiry. Please try again.');
        return;
      }

      setSubmitted(true);
      setSchoolName('');
      setContactName('');
      setRole(ROLE_OPTIONS[0]);
      setEmail('');
      setPhone('');
      setStudentCount(STUDENT_COUNT_OPTIONS[1]);
      setNotes('');
      setFieldErrors({});
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div
        role="status"
        style={{
          padding: '22px 24px',
          borderRadius: '14px',
          backgroundColor: 'rgba(8, 126, 139, 0.06)',
          border: '1px solid rgba(8, 126, 139, 0.2)',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <strong style={{ fontSize: '16px', color: 'var(--color-roles-primary)' }}>
          Enquiry sent
        </strong>
        <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.55, color: 'var(--color-roles-on-surface-variant)' }}>
          Thank you for reaching out. Your school&apos;s details have been received and we will follow up with you shortly.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="sp-btn-secondary"
          style={{
            alignSelf: 'flex-start',
            marginTop: '4px',
            padding: '8px 16px',
            borderRadius: '999px',
            border: '1px solid rgba(8, 126, 139, 0.22)',
            backgroundColor: 'var(--color-roles-surface)',
            color: 'var(--color-roles-primary)',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Send another enquiry
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
    >
      <style>{`
        .sp-enquiry-input {
          width: 100%;
          box-sizing: border-box;
          padding: 11px 13px;
          border-radius: 10px;
          border: 1.5px solid var(--color-roles-outline-color);
          background-color: var(--color-roles-surface);
          color: var(--color-roles-on-surface);
          font-size: 14px;
          font-family: inherit;
          outline: none;
          transition: border-color 0.15s ease;
        }
        .sp-enquiry-input:focus {
          outline: none;
          border-color: var(--color-roles-primary);
        }
        .sp-enquiry-input[aria-invalid="true"] {
          border-color: #dc2626;
        }
      `}</style>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '14px 18px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label
            htmlFor="enquiry-school-name"
            style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-roles-on-surface)' }}
          >
            School Name *
          </label>
          <input
            id="enquiry-school-name"
            type="text"
            maxLength={150}
            value={schoolName}
            aria-invalid={Boolean(fieldErrors.schoolName)}
            aria-describedby={fieldErrors.schoolName ? 'enquiry-school-name-error' : undefined}
            onChange={(e) => handleFieldChange('schoolName', e.target.value, setSchoolName)}
            onBlur={() => handleBlur('schoolName', schoolName)}
            placeholder="e.g. Greenfield Academy"
            className="sp-enquiry-input"
          />
          {fieldErrors.schoolName && (
            <span id="enquiry-school-name-error" role="alert" style={{ fontSize: '12px', color: '#b91c1c' }}>
              {fieldErrors.schoolName}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label
            htmlFor="enquiry-contact-name"
            style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-roles-on-surface)' }}
          >
            Your Full Name *
          </label>
          <input
            id="enquiry-contact-name"
            type="text"
            maxLength={120}
            value={contactName}
            aria-invalid={Boolean(fieldErrors.contactName)}
            aria-describedby={fieldErrors.contactName ? 'enquiry-contact-name-error' : undefined}
            onChange={(e) => handleFieldChange('contactName', e.target.value, setContactName)}
            onBlur={() => handleBlur('contactName', contactName)}
            placeholder="e.g. Amina Bello"
            className="sp-enquiry-input"
          />
          {fieldErrors.contactName && (
            <span id="enquiry-contact-name-error" role="alert" style={{ fontSize: '12px', color: '#b91c1c' }}>
              {fieldErrors.contactName}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label
            htmlFor="enquiry-role"
            style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-roles-on-surface)' }}
          >
            Role / Title *
          </label>
          <div style={{ position: 'relative', width: '100%' }}>
            <select
              id="enquiry-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="sp-enquiry-input"
              style={{
                appearance: 'none',
                WebkitAppearance: 'none',
                paddingRight: '38px',
                cursor: 'pointer',
              }}
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                position: 'absolute',
                right: '14px',
                top: '50%',
                transform: 'translateY(-50%)',
                pointerEvents: 'none',
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label
            htmlFor="enquiry-email"
            style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-roles-on-surface)' }}
          >
            Email Address *
          </label>
          <input
            id="enquiry-email"
            type="email"
            maxLength={160}
            value={email}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'enquiry-email-error' : undefined}
            onChange={(e) => handleFieldChange('email', e.target.value, setEmail)}
            onBlur={() => handleBlur('email', email)}
            placeholder="name@school.edu.ng"
            className="sp-enquiry-input"
          />
          {fieldErrors.email && (
            <span id="enquiry-email-error" role="alert" style={{ fontSize: '12px', color: '#b91c1c' }}>
              {fieldErrors.email}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label
            htmlFor="enquiry-phone"
            style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-roles-on-surface)' }}
          >
            Phone / WhatsApp Number *
          </label>
          <input
            id="enquiry-phone"
            type="tel"
            maxLength={30}
            value={phone}
            aria-invalid={Boolean(fieldErrors.phone)}
            aria-describedby={fieldErrors.phone ? 'enquiry-phone-error' : undefined}
            onChange={(e) => handleFieldChange('phone', e.target.value, setPhone)}
            onBlur={() => handleBlur('phone', phone)}
            placeholder="+234 800 000 0000"
            className="sp-enquiry-input"
          />
          {fieldErrors.phone && (
            <span id="enquiry-phone-error" role="alert" style={{ fontSize: '12px', color: '#b91c1c' }}>
              {fieldErrors.phone}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label
            htmlFor="enquiry-student-count"
            style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-roles-on-surface)' }}
          >
            Approximate Student Count *
          </label>
          <div style={{ position: 'relative', width: '100%' }}>
            <select
              id="enquiry-student-count"
              value={studentCount}
              onChange={(e) => setStudentCount(e.target.value)}
              className="sp-enquiry-input"
              style={{
                appearance: 'none',
                WebkitAppearance: 'none',
                paddingRight: '38px',
                cursor: 'pointer',
              }}
            >
              {STUDENT_COUNT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                position: 'absolute',
                right: '14px',
                top: '50%',
                transform: 'translateY(-50%)',
                pointerEvents: 'none',
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <label
          htmlFor="enquiry-notes"
          style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-roles-on-surface)' }}
        >
          Notes or Questions (Optional)
        </label>
        <textarea
          id="enquiry-notes"
          rows={3}
          maxLength={1500}
          value={notes}
          aria-invalid={Boolean(fieldErrors.notes)}
          aria-describedby={fieldErrors.notes ? 'enquiry-notes-error' : undefined}
          onChange={(e) => handleFieldChange('notes', e.target.value, setNotes)}
          onBlur={() => handleBlur('notes', notes)}
          placeholder="Share your target term, questions, or preferred time to connect..."
          className="sp-enquiry-input"
          style={{ resize: 'vertical' }}
        />
        {fieldErrors.notes && (
          <span id="enquiry-notes-error" role="alert" style={{ fontSize: '12px', color: '#b91c1c' }}>
            {fieldErrors.notes}
          </span>
        )}
      </div>

      {error && (
        <div
          role="alert"
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            fontSize: '13.5px',
            fontWeight: 500,
          }}
        >
          {error}
        </div>
      )}

      <div>
        <button
          type="submit"
          disabled={submitting}
          className="sp-cta-interactive"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            backgroundColor: 'var(--color-roles-primary)',
            color: 'var(--color-roles-on-primary)',
            fontFamily: 'var(--typography-label-large-fontfamily)',
            fontSize: '14px',
            fontWeight: 600,
            padding: '11px 24px',
            border: 'none',
            borderRadius: '999px',
            cursor: submitting ? 'not-allowed' : 'pointer',
            opacity: submitting ? 0.75 : 1,
            boxShadow: '0 6px 16px rgba(8, 126, 139, 0.18)',
          }}
        >
          {submitting ? 'Sending enquiry...' : 'Submit School Enquiry'}
        </button>
      </div>
    </form>
  );
}
