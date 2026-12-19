'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { StaffAccountDropdown } from './StaffAccountDropdown';
import { getInitials } from '@/app/(parent)/components/account';

export interface StaffNavProps {
  staffName: string;
  staffEmail: string;
  roleBadgeText: string;
  isAdmin: boolean;
  isFrontDesk?: boolean;
}

interface StaffNavDestination {
  label: string;
  href: string;
  exact?: boolean;
  icon: React.ReactNode;
}

const ICONS = {
  dashboard: (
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
  students: (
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
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <line x1="19" y1="8" x2="19" y2="14" />
      <line x1="22" y1="11" x2="16" y2="11" />
    </svg>
  ),
  guardianLinks: (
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
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  ),
  payments: (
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
  attendance: (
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
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  ),
  info: (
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
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  ),
  reports: (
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
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
      <line x1="4" y1="22" x2="4" y2="15" />
    </svg>
  ),
  settings: (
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
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
  staffAccounts: (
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
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
};

export function getStaffNavDestinations(
  isAdmin: boolean,
  isFrontDesk = false
): StaffNavDestination[] {
  const destinations: StaffNavDestination[] = [
    {
      label: 'Dashboard',
      href: '/dashboard',
      exact: true,
      icon: ICONS.dashboard,
    },
  ];

  if (isAdmin || isFrontDesk) {
    destinations.push({
      label: 'Student Intake',
      href: '/students',
      exact: false,
      icon: ICONS.students,
    });
  }

  destinations.push({
    label: 'Guardian Links',
    href: '/guardian-links',
    exact: false,
    icon: ICONS.guardianLinks,
  });

  if (isAdmin || isFrontDesk) {
    destinations.push({
      label: isAdmin ? 'Fee Management' : 'Fee Lookup',
      href: '/payments',
      exact: false,
      icon: ICONS.payments,
    });
  }

  destinations.push({
    label: 'Attendance',
    href: '/attendance',
    exact: false,
    icon: ICONS.attendance,
  });

  if (isAdmin || !isFrontDesk) {
    destinations.push({
      label: 'School Info',
      href: '/info',
      exact: false,
      icon: ICONS.info,
    });
  }

  return destinations;
}

export function StaffNav({
  staffName,
  staffEmail,
  roleBadgeText,
  isAdmin,
  isFrontDesk = false,
}: StaffNavProps) {
  const pathname = usePathname();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const hamburgerButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const destinations = getStaffNavDestinations(isAdmin, isFrontDesk);

  const isNavActive = (item: StaffNavDestination) => {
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
        .sp-staff-nav-desktop {
          display: flex !important;
          align-items: center;
          gap: 4px;
        }
        .sp-staff-nav-mobile-toggle {
          display: none !important;
        }
        .sp-staff-account-desktop {
          display: inline-flex;
        }
        @media (max-width: 900px) {
          .sp-staff-nav-desktop {
            display: none !important;
          }
          .sp-staff-nav-mobile-toggle {
            display: inline-flex !important;
          }
          .sp-staff-account-desktop {
            display: none !important;
          }
          .sp-staff-brand-text {
            font-size: 18px !important;
            letter-spacing: -0.05em !important;
          }
          .sp-staff-role-desktop {
            display: none !important;
          }
        }
        @keyframes spStaffDrawerFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>

      {/* HORIZONTAL NAVIGATION HEADER */}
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
          gap: '12px',
        }}
      >
        {/* LEFT: Branding & Role Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
          <Link
            href="/dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              textDecoration: 'none',
            }}
            aria-label="SchoolPass Staff Portal Dashboard"
          >
            <span
              className="sp-staff-brand-text"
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
          </Link>
          <span
            aria-hidden="true"
            className="sp-staff-role-desktop"
            style={{
              width: '1px',
              height: '16px',
              backgroundColor: 'var(--color-roles-outline-color)',
            }}
          />
          <span
            className="sp-staff-role-desktop"
            style={{
              fontSize: '11px',
              color: 'var(--color-roles-on-surface-variant)',
              padding: '2px 8px',
              backgroundColor: 'var(--color-roles-surface-variant)',
              borderRadius: '4px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              whiteSpace: 'nowrap',
            }}
          >
            {roleBadgeText}
          </span>
        </div>

        {/* CENTRE: Desktop Horizontal Navigation Links */}
        <nav
          aria-label="Staff primary navigation"
          className="sp-staff-nav-desktop"
        >
          {destinations.map((item) => {
            const active = isNavActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                style={{
                  padding: '8px 12px',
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
                  whiteSpace: 'nowrap',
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

        {/* RIGHT: Initials Avatar Dropdown (Desktop) & Mobile Hamburger */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
          <div className="sp-staff-account-desktop">
            <StaffAccountDropdown
              staffName={staffName}
              staffEmail={staffEmail}
              roleBadgeText={roleBadgeText}
              isAdmin={isAdmin}
            />
          </div>

          <button
            ref={hamburgerButtonRef}
            type="button"
            className="sp-staff-nav-mobile-toggle"
            aria-label="Open mobile navigation menu"
            aria-expanded={isDrawerOpen}
            aria-controls="sp-staff-mobile-drawer"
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

      {/* MOBILE SLIDE-OUT DRAWER & BACKDROP */}
      {isDrawerOpen && (
        <>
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
              animation: 'spStaffDrawerFadeIn 0.2s ease-out',
            }}
          />

          <div
            id="sp-staff-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Staff Portal Navigation Menu"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              bottom: 0,
              width: '290px',
              maxWidth: '85vw',
              height: '100dvh',
              backgroundColor: 'var(--color-roles-surface)',
              zIndex: 9001,
              boxShadow: '4px 0 24px rgba(0, 0, 0, 0.2)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxSizing: 'border-box',
              animation: 'spStaffDrawerFadeIn 0.2s ease-out',
            }}
          >
            {/* Drawer Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 18px',
                borderBottom: '1px solid var(--color-roles-outline-variant)',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  className="sp-staff-brand-text"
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
                padding: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                flex: '1 1 auto',
                minHeight: 0,
                overflowY: 'auto',
              }}
            >
              {(isAdmin
                ? [
                    ...destinations,
                    {
                      label: 'Settings',
                      href: '/settings',
                      exact: false,
                      icon: ICONS.settings,
                    },
                    {
                      label: 'Staff Accounts',
                      href: '/staff-accounts',
                      exact: false,
                      icon: ICONS.staffAccounts,
                    },
                  ]
                : destinations
              ).map((item) => {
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
                      padding: '10px 14px',
                      borderRadius: '8px',
                      textDecoration: 'none',
                      fontSize: '14.5px',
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

            {/* Drawer Footer with Account Details & Actions (moved from navbar popup on mobile) */}
            <div
              style={{
                padding: '14px 16px',
                borderTop: '1px solid var(--color-roles-outline-variant)',
                backgroundColor: 'var(--color-roles-surface-variant)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--color-roles-primary)',
                    color: 'var(--color-roles-on-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '13px',
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  {getInitials(staffName, staffEmail)}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontSize: '13.5px',
                      fontWeight: 700,
                      color: 'var(--color-roles-on-surface)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    title={staffName}
                  >
                    {staffName || roleBadgeText}
                  </div>
                  <div
                    style={{
                      fontSize: '11.5px',
                      color: 'var(--color-roles-on-surface-variant)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    title={staffEmail}
                  >
                    {staffEmail}
                  </div>
                </div>
              </div>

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
                  {roleBadgeText}
                </span>
              </div>

              <form action="/api/auth/logout" method="POST" style={{ margin: 0, padding: 0 }}>
                <button
                  type="submit"
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid rgba(220, 38, 38, 0.25)',
                    backgroundColor: 'var(--color-roles-surface)',
                    color: 'var(--color-roles-error)',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textAlign: 'center',
                  }}
                >
                  Sign Out
                </button>
              </form>
            </div>
          </div>
        </>
      )}
    </>
  );
}
