'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { getInitials } from './account';

export { getInitials };

export interface AccountDropdownProps {
  parentName: string;
  parentEmail: string;
  isEmailVerified?: boolean;
  linkedChildrenCount?: number;
}

export function AccountDropdown({
  parentName,
  parentEmail,
  isEmailVerified = true,
  linkedChildrenCount,
}: AccountDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const initials = getInitials(parentName, parentEmail);

  // Close dropdown on click outside or on Escape key
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const toggleDropdown = () => {
    setIsOpen((prev) => !prev);
  };

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        display: 'inline-block',
      }}
    >
      {/* ========================================================
          ROUND INITIALS AVATAR BUTTON
          ======================================================== */}
      <button
        ref={buttonRef}
        type="button"
        id="account-menu-button"
        aria-label={`Account menu for ${parentName || 'Parent'}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={toggleDropdown}
        style={{
          width: '38px',
          height: '38px',
          borderRadius: '50%',
          backgroundColor: 'var(--color-roles-primary)',
          color: 'var(--color-roles-on-primary)',
          border: isOpen
            ? '2px solid var(--color-roles-primary)'
            : '2px solid var(--color-roles-surface)',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.12)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 700,
          fontSize: '13px',
          letterSpacing: '0.04em',
          cursor: 'pointer',
          padding: 0,
          transition: 'transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease',
          outline: 'none',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.04)';
          e.currentTarget.style.boxShadow = '0 2px 6px rgba(0, 0, 0, 0.18)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)';
          e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.12)';
        }}
        onFocus={(e) => {
          e.currentTarget.style.boxShadow =
            '0 0 0 2px var(--color-roles-background), 0 0 0 4px var(--color-roles-primary)';
        }}
        onBlur={(e) => {
          e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.12)';
        }}
      >
        {initials}
      </button>

      {/* ========================================================
          ACCOUNT DROPDOWN MENU
          ======================================================== */}
      {isOpen && (
        <div
          role="menu"
          aria-labelledby="account-menu-button"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            width: '290px',
            backgroundColor: 'var(--color-roles-surface)',
            color: 'var(--color-roles-on-surface)',
            border: '1px solid var(--color-roles-outline-variant)',
            borderRadius: '12px',
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.14)',
            zIndex: 1000,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            animation: 'fadeIn 0.15s ease-out',
          }}
        >
          {/* Header Profile Section */}
          <div
            style={{
              padding: '16px',
              backgroundColor: 'var(--color-roles-surface-variant)',
              borderBottom: '1px solid var(--color-roles-outline-variant)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--color-roles-primary)',
                  color: 'var(--color-roles-on-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '15px',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                {initials}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
                <span
                  style={{
                    fontFamily: 'var(--typography-label-large-fontfamily)',
                    fontSize: '15px',
                    fontWeight: 700,
                    color: 'var(--color-roles-on-surface)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={parentName}
                >
                  {parentName || 'Parent / Guardian'}
                </span>
                <span
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-roles-on-surface-variant)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={parentEmail}
                >
                  {parentEmail}
                </span>
              </div>
            </div>

            {/* Badges Row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '2px 8px',
                  borderRadius: '4px',
                  backgroundColor: 'var(--color-roles-surface)',
                  color: 'var(--color-roles-primary)',
                  border: '1px solid var(--color-roles-outline-variant)',
                }}
              >
                Parent Account
              </span>
              {isEmailVerified ? (
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: '4px',
                    backgroundColor: '#e6f4ea',
                    color: '#137333',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <span style={{ fontSize: '12px' }}>✓</span> Verified
                </span>
              ) : (
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: '4px',
                    backgroundColor: '#fef7e0',
                    color: '#b06000',
                  }}
                >
                  Unverified Email
                </span>
              )}
            </div>

            {/* Linked Children Quick Summary */}
            {linkedChildrenCount !== undefined && (
              <div
                style={{
                  fontSize: '12px',
                  color: 'var(--color-roles-on-surface-variant)',
                  display: 'flex',
                  alignItems: 'center',
                  paddingTop: '4px',
                }}
              >
                <span>
                  {linkedChildrenCount === 0
                    ? 'No linked children'
                    : linkedChildrenCount === 1
                    ? '1 linked child'
                    : `${linkedChildrenCount} linked children`}
                </span>
              </div>
            )}
          </div>

          {/* Menu Items */}
          <div style={{ padding: '8px 0', display: 'flex', flexDirection: 'column' }}>
            <Link
              href="/auth/forgot-password"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '10px 16px',
                fontSize: '14px',
                fontWeight: 500,
                color: 'var(--color-roles-on-surface)',
                textDecoration: 'none',
                transition: 'background-color 0.1s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--color-roles-surface-variant)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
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
                style={{ color: 'var(--color-roles-primary)', flexShrink: 0 }}
                aria-hidden="true"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>Reset Password</span>
            </Link>

            <div
              style={{
                height: '1px',
                backgroundColor: 'var(--color-roles-outline-variant)',
                margin: '6px 0',
              }}
            />

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 16px',
                fontSize: '11px',
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              <Link
                href="/privacy"
                onClick={() => setIsOpen(false)}
                style={{ color: 'inherit', textDecoration: 'none' }}
              >
                Privacy Policy
              </Link>
              <span>•</span>
              <Link
                href="/terms"
                onClick={() => setIsOpen(false)}
                style={{ color: 'inherit', textDecoration: 'none' }}
              >
                Terms of Service
              </Link>
            </div>

            <div
              style={{
                height: '1px',
                backgroundColor: 'var(--color-roles-outline-variant)',
                margin: '6px 0',
              }}
            />

            {/* ========================================================
                SIGN OUT ITEM IN DROPDOWN
                ======================================================== */}
            <form action="/api/auth/logout" method="POST" style={{ margin: 0, padding: 0 }}>
              <button
                type="submit"
                role="menuitem"
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 16px',
                  fontSize: '14px',
                  fontWeight: 600,
                  color: 'var(--color-roles-error)',
                  backgroundColor: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'background-color 0.1s ease',
                  fontFamily: 'inherit',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--color-roles-error-container)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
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
                  style={{ color: 'var(--color-roles-error)', flexShrink: 0 }}
                  aria-hidden="true"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span>Sign Out</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
