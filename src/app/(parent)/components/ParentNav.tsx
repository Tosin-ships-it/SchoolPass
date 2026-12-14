'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AccountDropdown } from './AccountDropdown';

export interface ParentNavProps {
  parentName: string;
  parentEmail: string;
  isEmailVerified?: boolean;
  linkedChildrenCount?: number;
}

interface NavDestination {
  label: string;
  href: string;
  exact?: boolean;
  icon: React.ReactNode;
}

const NAV_DESTINATIONS: NavDestination[] = [
  {
    label: 'Dashboard',
    href: '/ask',
    exact: true,
    icon: (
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
        <rect x="3" y="3" width="7" height="9" rx="1" />
        <rect x="14" y="3" width="7" height="5" rx="1" />
        <rect x="14" y="12" width="7" height="9" rx="1" />
        <rect x="3" y="16" width="7" height="5" rx="1" />
      </svg>
    ),
  },
  {
    label: 'My Records',
    href: '/records',
    exact: false,
    icon: (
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
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    ),
  },
  {
    label: 'Pay Fees',
    href: '/pay',
    exact: false,
    icon: (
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
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <line x1="2" y1="10" x2="22" y2="10" />
      </svg>
    ),
  },
];

export function ParentNav({
  parentName,
  parentEmail,
  isEmailVerified = true,
  linkedChildrenCount,
}: ParentNavProps) {
  const pathname = usePathname();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const hamburgerButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Helper to determine if a nav destination is currently active
  const isNavActive = (item: NavDestination) => {
    if (!pathname) return false;
    if (item.exact) {
      return pathname === item.href || pathname === `${item.href}/`;
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  // Prevent background scrolling when mobile drawer is open
  useEffect(() => {
    if (isDrawerOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      // Focus close button in drawer when opened
      closeButtonRef.current?.focus();

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          setIsDrawerOpen(false);
          hamburgerButtonRef.current?.focus();
        }
      };

      document.addEventListener('keydown', handleKeyDown);

      return () => {
        document.body.style.overflow = originalOverflow;
        document.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isDrawerOpen]);

  return (
    <>
      <style>{`
        .sp-parent-nav-desktop {
          display: flex !important;
          align-items: center;
          gap: 6px;
        }
        .sp-parent-nav-mobile-toggle {
          display: none !important;
        }
        @media (max-width: 768px) {
          .sp-parent-nav-desktop {
            display: none !important;
          }
          .sp-parent-nav-mobile-toggle {
            display: inline-flex !important;
          }
        }
        @keyframes spDrawerFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>

      {/* ========================================================
          HORIZONTAL NAVIGATION HEADER
          ======================================================== */}
      <header
        role="banner"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: '16px',
          borderBottom: '1px solid var(--color-roles-outline-variant)',
          width: '100%',
          position: 'relative',
        }}
      >
        {/* LEFT: Branding */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Link
            href="/ask"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              textDecoration: 'none',
            }}
            aria-label="SchoolPass Parent Portal Dashboard"
          >
            <span
              style={{
                fontFamily: 'var(--typography-title-large-fontfamily)',
                fontSize: 'var(--typography-title-large-fontsize)',
                fontWeight: 700,
                color: 'var(--color-roles-primary)',
                letterSpacing: '-0.03em',
              }}
            >
              SchoolPass
            </span>
            <span
              style={{
                fontSize: '11px',
                color: 'var(--color-roles-on-surface-variant)',
                padding: '2px 8px',
                backgroundColor: 'var(--color-roles-surface-variant)',
                borderRadius: '4px',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Parent Portal
            </span>
          </Link>
        </div>

        {/* CENTRE: Desktop Navigation Links */}
        <nav
          aria-label="Parent portal primary navigation"
          className="sp-parent-nav-desktop"
        >
          {NAV_DESTINATIONS.map((item) => {
            const active = isNavActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  fontSize: '14px',
                  fontWeight: active ? 700 : 500,
                  color: active
                    ? 'var(--color-roles-primary)'
                    : 'var(--color-roles-on-surface-variant)',
                  backgroundColor: active
                    ? 'var(--color-roles-surface-variant)'
                    : 'transparent',
                  transition: 'background-color 0.15s ease, color 0.15s ease',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
                onMouseEnter={(e) => {
                  if (!active) {
                    e.currentTarget.style.backgroundColor = 'rgba(0, 0, 0, 0.04)';
                    e.currentTarget.style.color = 'var(--color-roles-on-surface)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = 'var(--color-roles-on-surface-variant)';
                  }
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* RIGHT: Avatar Dropdown & Mobile Hamburger */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <AccountDropdown
            parentName={parentName}
            parentEmail={parentEmail}
            isEmailVerified={isEmailVerified}
            linkedChildrenCount={linkedChildrenCount}
          />

          {/* Mobile Hamburger Menu Toggle Button */}
          <button
            ref={hamburgerButtonRef}
            type="button"
            className="sp-parent-nav-mobile-toggle"
            aria-label="Open mobile navigation menu"
            aria-expanded={isDrawerOpen}
            aria-controls="sp-parent-mobile-drawer"
            onClick={() => setIsDrawerOpen(true)}
            style={{
              padding: '8px',
              borderRadius: '8px',
              border: '1px solid var(--color-roles-outline-variant)',
              backgroundColor: 'var(--color-roles-surface)',
              color: 'var(--color-roles-on-surface)',
              cursor: 'pointer',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background-color 0.15s ease',
            }}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>
      </header>

      {/* ========================================================
          MOBILE SLIDE-OUT DRAWER & BACKDROP
          ======================================================== */}
      {isDrawerOpen && (
        <>
          {/* Backdrop */}
          <div
            className="sp-drawer-backdrop"
            onClick={() => setIsDrawerOpen(false)}
            aria-hidden="true"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: '100vw',
              height: '100vh',
              backgroundColor: 'rgba(0, 0, 0, 0.45)',
              backdropFilter: 'blur(2px)',
              zIndex: 9000,
              animation: 'spDrawerFadeIn 0.2s ease-out',
            }}
          />

          {/* Drawer Panel */}
          <div
            id="sp-parent-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Parent Portal Navigation Menu"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              bottom: 0,
              width: '290px',
              maxWidth: '85vw',
              height: '100vh',
              backgroundColor: 'var(--color-roles-surface)',
              zIndex: 9001,
              boxShadow: '4px 0 24px rgba(0, 0, 0, 0.2)',
              display: 'flex',
              flexDirection: 'column',
              boxSizing: 'border-box',
              animation: 'spDrawerFadeIn 0.2s ease-out',
            }}
          >
            {/* Drawer Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: '1px solid var(--color-roles-outline-variant)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    fontFamily: 'var(--typography-title-large-fontfamily)',
                    fontSize: 'var(--typography-title-large-fontsize)',
                    fontWeight: 700,
                    color: 'var(--color-roles-primary)',
                    letterSpacing: '-0.03em',
                  }}
                >
                  SchoolPass
                </span>
                <span
                  style={{
                    fontSize: '10px',
                    color: 'var(--color-roles-on-surface-variant)',
                    padding: '2px 6px',
                    backgroundColor: 'var(--color-roles-surface-variant)',
                    borderRadius: '4px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                  }}
                >
                  Menu
                </span>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => {
                  setIsDrawerOpen(false);
                  hamburgerButtonRef.current?.focus();
                }}
                aria-label="Close navigation menu"
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '6px',
                  color: 'var(--color-roles-on-surface)',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Drawer Navigation Links */}
            <nav
              aria-label="Mobile navigation links"
              style={{
                padding: '16px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                flex: 1,
                overflowY: 'auto',
              }}
            >
              {NAV_DESTINATIONS.map((item) => {
                const active = isNavActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsDrawerOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px 16px',
                      borderRadius: '8px',
                      textDecoration: 'none',
                      fontSize: '15px',
                      fontWeight: active ? 700 : 500,
                      color: active
                        ? 'var(--color-roles-primary)'
                        : 'var(--color-roles-on-surface)',
                      backgroundColor: active
                        ? 'var(--color-roles-surface-variant)'
                        : 'transparent',
                      transition: 'background-color 0.15s ease',
                    }}
                  >
                    <span
                      style={{
                        color: active
                          ? 'var(--color-roles-primary)'
                          : 'var(--color-roles-on-surface-variant)',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Drawer Footer with Authenticated Parent Details */}
            <div
              style={{
                padding: '16px 20px',
                borderTop: '1px solid var(--color-roles-outline-variant)',
                backgroundColor: 'var(--color-roles-surface-variant)',
                fontSize: '12px',
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              <div
                style={{
                  fontWeight: 600,
                  color: 'var(--color-roles-on-surface)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={parentName}
              >
                {parentName || 'Parent / Guardian'}
              </div>
              <div
                style={{
                  fontSize: '11px',
                  marginTop: '2px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={parentEmail}
              >
                {parentEmail}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
