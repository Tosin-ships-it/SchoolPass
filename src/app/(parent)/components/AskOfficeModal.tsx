'use client';

import React, { useEffect } from 'react';
import { AskOfficeClient } from '../office/AskOfficeClient';

interface AskOfficeModalProps {
  isOpen: boolean;
  onClose: () => void;
  whatsappNumber: string | null;
  frontDeskEmail?: string | null;
  initialQuestion?: string;
}

export function AskOfficeModal({
  isOpen,
  onClose,
  whatsappNumber,
  frontDeskEmail = null,
  initialQuestion = '',
}: AskOfficeModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ask-office-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        overflowY: 'auto',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '580px',
          maxHeight: '90dvh',
          overflowY: 'auto',
          backgroundColor: 'var(--color-roles-background)',
          border: '1px solid var(--color-roles-outline-color)',
          borderRadius: '16px',
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.22)',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div>
            <h2
              id="ask-office-modal-title"
              style={{
                margin: 0,
                fontSize: '18px',
                fontWeight: 700,
                color: 'var(--color-roles-on-surface)',
              }}
            >
              Ask the Office
            </h2>
            <p
              style={{
                margin: '2px 0 0',
                fontSize: '12.5px',
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              Reach the school&apos;s designated Front Desk Officer via WhatsApp.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ask the Office modal"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              border: '1px solid var(--color-roles-outline-color)',
              backgroundColor: 'var(--color-roles-surface)',
              color: 'var(--color-roles-on-surface-variant)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <AskOfficeClient
          key={initialQuestion}
          whatsappNumber={whatsappNumber}
          frontDeskEmail={frontDeskEmail}
          initialQuestion={initialQuestion}
          onClose={onClose}
        />
      </div>
    </div>
  );
}
