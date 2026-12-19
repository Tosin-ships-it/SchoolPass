'use client';

import React, { useState } from 'react';
import Link from 'next/link';

const MAX_WHATSAPP_QUESTION_LENGTH = 1000;

interface AskOfficeClientProps {
  whatsappNumber: string | null;
  frontDeskEmail?: string | null;
  initialQuestion?: string;
  onClose?: () => void;
}

export function buildWhatsAppDeepLink(
  whatsappNumber: string,
  question: string
): { url: string; truncated: boolean } {
  const cleanNumber = whatsappNumber.replace(/[^\d]/g, '');
  const trimmed = question.trim();
  const truncated = trimmed.length > MAX_WHATSAPP_QUESTION_LENGTH;
  const safeText = truncated
    ? `${trimmed.slice(0, MAX_WHATSAPP_QUESTION_LENGTH - 3)}...`
    : trimmed;

  return {
    url: `https://wa.me/${cleanNumber}?text=${encodeURIComponent(safeText)}`,
    truncated,
  };
}

export function AskOfficeClient({
  whatsappNumber,
  frontDeskEmail = null,
  initialQuestion = '',
  onClose,
}: AskOfficeClientProps) {
  const [question, setQuestion] = useState(initialQuestion);
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [openedWhatsApp, setOpenedWhatsApp] = useState(false);
  const [wasTruncated, setWasTruncated] = useState(false);

  const cleanEmail = frontDeskEmail?.trim() || '';

  const hasValidNumber = Boolean(
    whatsappNumber && whatsappNumber.replace(/[^\d]/g, '').length >= 7
  );
  const trimmedQuestion = question.trim();
  const canSubmit = hasValidNumber && trimmedQuestion.length > 0;

  const handleOpenWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !whatsappNumber) return;

    const { url, truncated } = buildWhatsAppDeepLink(whatsappNumber, trimmedQuestion);
    setWasTruncated(truncated);
    setOpenedWhatsApp(true);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleCopyNumber = async () => {
    if (!whatsappNumber) return;
    try {
      await navigator.clipboard.writeText(whatsappNumber);
      setCopiedNumber(true);
      setTimeout(() => setCopiedNumber(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleCopyEmail = async () => {
    if (!cleanEmail) return;
    try {
      await navigator.clipboard.writeText(cleanEmail);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const emailCard = cleanEmail ? (
    <section
      aria-label="Front Desk Officer email address"
      style={{
        backgroundColor: 'var(--color-roles-surface)',
        border: '1px solid var(--color-roles-outline-color)',
        borderRadius: '10px',
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
        <span
          style={{
            fontSize: '12px',
            fontWeight: 600,
            color: 'var(--color-roles-on-surface-variant)',
          }}
        >
          Front Desk Officer Email
        </span>
        <a
          href={`mailto:${cleanEmail}`}
          style={{
            fontSize: '14px',
            fontWeight: 700,
            color: 'var(--color-roles-primary)',
            textDecoration: 'none',
          }}
        >
          {cleanEmail}
        </a>
      </div>

      <button
        type="button"
        onClick={handleCopyEmail}
        style={{
          padding: '7px 14px',
          borderRadius: '8px',
          border: '1px solid var(--color-roles-outline-color)',
          backgroundColor: 'var(--color-roles-background)',
          color: copiedEmail ? '#047857' : 'var(--color-roles-on-surface)',
          fontSize: '12.5px',
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        {copiedEmail ? '✓ Email copied' : 'Copy email'}
      </button>
    </section>
  ) : null;

  if (!hasValidNumber) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <section
          aria-label="Front Desk Officer contact unavailable"
          style={{
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-color)',
            boxShadow: 'var(--effect-soft-shadow)',
            borderRadius: '12px',
            padding: '28px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: '16px',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface)',
            }}
          >
            Office contact is not yet configured
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: '13.5px',
              lineHeight: 1.6,
              color: 'var(--color-roles-on-surface-variant)',
            }}
          >
            The school&apos;s Front Desk Officer WhatsApp number has not been set up yet. Please
            contact the school administration directly, or ask the school Owner/Admin to configure
            the Front Desk Officer WhatsApp number in school settings.
          </p>
          <div>
            {onClose ? (
              <button
                type="button"
                onClick={onClose}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-background)',
                  color: 'var(--color-roles-primary)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                &larr; Back to Dashboard
              </button>
            ) : (
              <Link
                href="/ask"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-background)',
                  color: 'var(--color-roles-primary)',
                  fontSize: '13px',
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                &larr; Back to Dashboard
              </Link>
            )}
          </div>
        </section>
        {emailCard}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section
        aria-labelledby="ask-office-form-heading"
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          boxShadow: 'var(--effect-soft-shadow)',
          borderRadius: '12px',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <h2
            id="ask-office-form-heading"
            style={{
              margin: 0,
              fontSize: '16px',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface)',
            }}
          >
            Send Your Question to the Front Desk Officer
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: '13px',
              lineHeight: 1.5,
              color: 'var(--color-roles-on-surface-variant)',
            }}
          >
            Write your question below and open WhatsApp to send it directly to the school&apos;s
            Front Desk Officer. Only your question text is prefilled—no parent or child name is
            included automatically.
          </p>
        </div>

        <form
          onSubmit={handleOpenWhatsApp}
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label
              htmlFor="ask-office-question"
              style={{
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--color-roles-on-surface)',
              }}
            >
              Your question
            </label>
            <textarea
              id="ask-office-question"
              rows={4}
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                setOpenedWhatsApp(false);
                setWasTruncated(false);
              }}
              placeholder="Type the question you want to send to the school office..."
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: '10px',
                border: '1.5px solid var(--color-roles-outline-color)',
                backgroundColor: 'var(--color-roles-background)',
                color: 'var(--color-roles-on-surface)',
                fontFamily: 'inherit',
                fontSize: '13.5px',
                lineHeight: 1.55,
                resize: 'vertical',
                boxSizing: 'border-box',
                outline: 'none',
              }}
            />
            {question.length > MAX_WHATSAPP_QUESTION_LENGTH && (
              <span
                style={{
                  fontSize: '12px',
                  color: '#b45309',
                  fontWeight: 500,
                }}
              >
                Your question exceeds {MAX_WHATSAPP_QUESTION_LENGTH} characters and will be
                shortened in the WhatsApp link.
              </span>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <button
              type="submit"
              disabled={!canSubmit}
              style={{
                height: '42px',
                padding: '0 20px',
                borderRadius: '999px',
                border: 'none',
                backgroundColor: canSubmit
                  ? 'var(--color-roles-primary)'
                  : 'var(--color-roles-outline-variant)',
                color: canSubmit ? '#ffffff' : 'var(--color-roles-on-surface-variant)',
                fontSize: '13.5px',
                fontWeight: 700,
                cursor: canSubmit ? 'pointer' : 'not-allowed',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: canSubmit ? '0 2px 6px rgba(8, 126, 139, 0.22)' : 'none',
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              </svg>
              <span>Open in WhatsApp</span>
            </button>

            {onClose ? (
              <button
                type="button"
                onClick={onClose}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  fontSize: '13px',
                  fontWeight: 600,
                  color: 'var(--color-roles-on-surface-variant)',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            ) : (
              <Link
                href="/ask"
                style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  color: 'var(--color-roles-primary)',
                  textDecoration: 'none',
                }}
              >
                &larr; Back to Ask the School
              </Link>
            )}
          </div>
        </form>

        {openedWhatsApp && (
          <div
            role="status"
            style={{
              padding: '12px 14px',
              borderRadius: '8px',
              backgroundColor: 'rgba(8, 126, 139, 0.06)',
              border: '1px solid rgba(8, 126, 139, 0.2)',
              fontSize: '12.5px',
              lineHeight: 1.5,
              color: 'var(--color-roles-on-surface)',
            }}
          >
            WhatsApp has been opened with your prefilled question. Please review and press Send
            inside WhatsApp to continue your conversation with the Front Desk Officer.
            {wasTruncated && ' Note: your message was shortened to fit WhatsApp link limits.'}
          </div>
        )}
      </section>

      {/* Fallback Plain-Text Number & Copy Action */}
      <section
        aria-label="Front Desk Officer WhatsApp number"
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          borderRadius: '10px',
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span
            style={{
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--color-roles-on-surface-variant)',
            }}
          >
            Front Desk Officer WhatsApp Number
          </span>
          <span
            style={{
              fontSize: '14px',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface)',
            }}
          >
            {whatsappNumber}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopyNumber}
          style={{
            padding: '7px 14px',
            borderRadius: '8px',
            border: '1px solid var(--color-roles-outline-color)',
            backgroundColor: 'var(--color-roles-background)',
            color: copiedNumber ? '#047857' : 'var(--color-roles-on-surface)',
            fontSize: '12.5px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {copiedNumber ? '✓ Number copied' : 'Copy number'}
        </button>
      </section>

      {emailCard}
    </div>
  );
}
