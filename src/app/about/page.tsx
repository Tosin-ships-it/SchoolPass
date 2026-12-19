import type { Metadata } from 'next';
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { getPublicSupportContacts } from '@/lib/attendance/calendar';
import { LandingHelpModal } from '../LandingHelpModal';
import { PublicFooter, PublicHeader, PublicSiteStyles } from '../PublicSiteChrome';

export const metadata: Metadata = {
  title: 'About Us | SchoolPass',
  description:
    'Learn why SchoolPass exists, the principles guiding the platform, and how we partner with participating schools to keep families informed.',
};

const PRINCIPLES = [
  {
    number: '01',
    title: 'Simplicity',
    description:
      'Parents should not have to search through scattered messages for school hours, attendance, or fee balances. Essential updates belong in one clear place.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    number: '02',
    title: 'Reliable Information',
    description:
      'Answers to general school questions come exclusively from information reviewed and approved by the school, reducing guesswork and mixed messages.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
      </svg>
    ),
  },
  {
    number: '03',
    title: 'Privacy by Design',
    description:
      'Approved public school information and private student records are kept strictly separate. Student records are never passed to AI models.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
  },
  {
    number: '04',
    title: 'Accountability',
    description:
      'Staff-recorded attendance remains the source of truth, payment updates are verified on the server, and key actions are logged for school oversight.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
  },
  {
    number: '05',
    title: 'Meaningful Connections',
    description:
      'When routine questions and daily confirmations are handled smoothly, school staff and parents have more time for the conversations that matter.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    number: '06',
    title: 'School Ownership',
    description:
      'Each participating school stays in control, managing its own academic terms, approved information, and verified guardian access.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
  },
];

const APPROACH_PILLARS = [
  {
    tag: 'Approved Info',
    title: 'School-controlled information',
    description:
      'Only school staff and administrators publish or update the approved school information used by Ask the School.',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    ),
  },
  {
    tag: 'Verified Links',
    title: 'Staff-approved guardian links',
    description:
      'Parents cannot self-link to a student. School staff review and approve every guardian relationship before private records are accessible.',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="8.5" cy="7" r="4" />
        <polyline points="17 11 19 13 23 9" />
      </svg>
    ),
  },
  {
    tag: 'Role Permissions',
    title: 'Clear operational boundaries',
    description:
      'Parent, staff, and admin accounts are separated with role-based permissions and server-side checks on every private request.',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <polyline points="9 12 11 14 15 10" />
      </svg>
    ),
  },
];

export default async function AboutPage() {
  const session = await getSession();
  const supportContacts = await getPublicSupportContacts().catch(() => null);

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        maxWidth: '1040px',
        margin: '0 auto',
        padding: '0 20px',
        boxSizing: 'border-box',
      }}
    >
      <PublicSiteStyles />
      <style>{`
        .sp-about-card {
          background-color: var(--color-roles-surface);
          border: 1px solid rgba(8, 126, 139, 0.1);
          border-radius: 16px;
          padding: 22px;
          transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
        }
        .sp-about-card:hover {
          transform: translateY(-3px);
          border-color: rgba(8, 126, 139, 0.24);
          box-shadow: 0 12px 28px rgba(0, 42, 47, 0.07);
        }
        .sp-approach-card {
          background-color: var(--color-roles-surface);
          border: 1px solid rgba(8, 126, 139, 0.1);
          border-radius: 18px;
          padding: 22px;
          box-shadow: 0 6px 20px rgba(0, 42, 47, 0.04);
          transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1),
            box-shadow 0.22s ease,
            border-color 0.22s ease;
        }
        .sp-approach-card:hover {
          transform: translateY(-4px);
          border-color: rgba(8, 126, 139, 0.26);
          box-shadow: 0 16px 34px rgba(8, 126, 139, 0.1);
        }
        .sp-dark-btn-secondary {
          transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.15s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .sp-dark-btn-secondary:hover {
          background-color: rgba(255, 255, 255, 0.22) !important;
          border-color: rgba(255, 255, 255, 0.55) !important;
          color: #ffffff !important;
          transform: translateY(-1px);
        }
        .sp-dark-cta-primary {
          transition: background-color 0.2s ease, box-shadow 0.2s ease, transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .sp-dark-cta-primary:hover {
          background-color: #ecfeff !important;
          color: #052e33 !important;
          box-shadow: 0 14px 28px rgba(0, 20, 24, 0.3) !important;
          transform: translateY(-2px);
        }
        .sp-dark-cta-arrow {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          border-radius: 999px;
          background-color: rgba(5, 46, 51, 0.1);
          transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.2s ease;
        }
        .sp-dark-cta-primary:hover .sp-dark-cta-arrow {
          transform: translateX(3px);
          background-color: rgba(5, 46, 51, 0.16);
        }
        @media (prefers-reduced-motion: reduce) {
          .sp-about-card,
          .sp-dark-btn-secondary,
          .sp-dark-cta-primary,
          .sp-dark-cta-arrow {
            transition: none;
          }
          .sp-about-card:hover,
          .sp-dark-btn-secondary:hover,
          .sp-dark-cta-primary:hover,
          .sp-dark-cta-primary:hover .sp-dark-cta-arrow {
            transform: none;
          }
        }
      `}</style>
      <PublicHeader session={session} activePath="/about" showSectionLinks={false} />

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', width: '100%' }}>
        {/* 1. Introduction / Hero */}
        <section
          aria-labelledby="about-heading"
          style={{
            width: '100vw',
            marginLeft: 'calc(50% - 50vw)',
            padding: '48px 0 44px 0',
            background:
              'linear-gradient(180deg, rgba(240, 249, 250, 0.95) 0%, rgba(8, 126, 139, 0.05) 80%, rgba(255, 255, 255, 0) 100%)',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              maxWidth: '1040px',
              margin: '0 auto',
              padding: '0 20px',
              boxSizing: 'border-box',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: '28px 40px',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignSelf: 'flex-start',
                  padding: '3px 10px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(8, 126, 139, 0.08)',
                  border: '1px solid rgba(8, 126, 139, 0.14)',
                  color: 'var(--color-roles-primary)',
                  fontSize: '11px',
                  fontWeight: 600,
                  letterSpacing: '0.02em',
                }}
              >
                About SchoolPass
              </span>
              <h1
                id="about-heading"
                style={{
                  fontFamily: 'var(--typography-display-small-fontfamily)',
                  fontSize: 'clamp(1.85rem, 3.8vw, 2.75rem)',
                  fontWeight: 'var(--typography-display-small-fontweight)',
                  lineHeight: 1.15,
                  letterSpacing: '-0.02em',
                  color: 'var(--color-roles-on-surface)',
                  margin: 0,
                }}
              >
                Connecting schools and families, simply.
              </h1>
              <p
                style={{
                  fontFamily: 'var(--typography-body-large-fontfamily)',
                  fontSize: '15.5px',
                  lineHeight: 1.6,
                  color: 'var(--color-roles-on-surface-variant)',
                  margin: 0,
                }}
              >
                SchoolPass brings approved school answers, daily attendance, arrival confirmations, and fee visibility into one clear place for families.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', paddingTop: '4px' }}>
                <Link
                  href="/for-schools"
                  className="sp-cta-interactive"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    backgroundColor: 'var(--color-roles-primary)',
                    color: 'var(--color-roles-on-primary)',
                    fontFamily: 'var(--typography-label-large-fontfamily)',
                    fontSize: '14px',
                    fontWeight: 600,
                    padding: '11px 12px 11px 22px',
                    boxShadow: '0 6px 16px rgba(8, 126, 139, 0.18)',
                    textDecoration: 'none',
                    borderRadius: '999px',
                  }}
                >
                  <span>For Schools</span>
                  <span className="sp-cta-arrow" aria-hidden="true">
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </span>
                </Link>
                <Link
                  href="/"
                  className="sp-btn-secondary"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'var(--color-roles-surface)',
                    border: '1px solid rgba(8, 126, 139, 0.2)',
                    color: 'var(--color-roles-primary)',
                    fontFamily: 'var(--typography-label-large-fontfamily)',
                    fontSize: '14px',
                    fontWeight: 600,
                    padding: '11px 20px',
                    textDecoration: 'none',
                    borderRadius: '999px',
                  }}
                >
                  Parent Portal
                </Link>
              </div>
            </div>

            {/* Right hero image */}
            <div
              style={{
                borderRadius: '20px',
                overflow: 'hidden',
                border: '1px solid rgba(8, 126, 139, 0.12)',
                boxShadow: '0 14px 34px rgba(0, 42, 47, 0.08)',
                backgroundColor: 'rgba(8, 126, 139, 0.03)',
                display: 'flex',
              }}
            >
              <Image
                src="/about-hero.jpg"
                alt="A school administrator and a mother sharing a reassuring conversation in a sunlit school reception area while a uniformed student stands nearby"
                width={1024}
                height={768}
                priority
                style={{
                  width: '100%',
                  height: 'auto',
                  objectFit: 'cover',
                  display: 'block',
                }}
              />
            </div>
          </div>
        </section>

        {/* 2. Why SchoolPass Exists */}
        <section
          aria-labelledby="why-exists-heading"
          style={{
            width: '100%',
            padding: '44px 0',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
            <div
              style={{
                maxWidth: '640px',
                margin: '0 auto',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: '8px',
              }}
            >
              <h2
                id="why-exists-heading"
                style={{
                  fontFamily: 'var(--typography-headline-small-fontfamily)',
                  fontSize: 'var(--typography-headline-small-fontsize)',
                  fontWeight: 600,
                  letterSpacing: '-0.02em',
                  color: 'var(--color-roles-on-surface)',
                  margin: 0,
                  lineHeight: 1.25,
                }}
              >
                Why SchoolPass Exists
              </h2>
              <p
                style={{
                  fontFamily: 'var(--typography-body-medium-fontfamily)',
                  fontSize: '15px',
                  lineHeight: 1.6,
                  color: 'var(--color-roles-on-surface-variant)',
                  margin: 0,
                }}
              >
                Families and school offices lose hours every week to routine enquiries and scattered updates. SchoolPass replaces guesswork with one clear, trusted space.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                gap: '22px',
                alignItems: 'stretch',
              }}
            >
              {/* Left: The Everyday Challenge (red-accented card) */}
              <div
                style={{
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid rgba(217, 45, 32, 0.18)',
                  borderTop: '3px solid #d92d20',
                  borderRadius: '20px',
                  padding: '24px',
                  boxShadow: '0 14px 34px rgba(217, 45, 32, 0.08)',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    paddingBottom: '16px',
                    borderBottom: '1px solid rgba(217, 45, 32, 0.1)',
                  }}
                >
                  <h3
                    style={{
                      fontFamily: 'var(--typography-title-medium-fontfamily)',
                      fontSize: '16px',
                      fontWeight: 700,
                      color: 'var(--color-roles-on-surface)',
                      margin: 0,
                    }}
                  >
                    Without a shared system
                  </h3>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      color: '#b42318',
                      backgroundColor: 'rgba(217, 45, 32, 0.09)',
                      padding: '3px 10px',
                      borderRadius: '999px',
                    }}
                  >
                    The Gap
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div
                    style={{
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'flex-start',
                      padding: '16px 0',
                      borderBottom: '1px solid rgba(217, 45, 32, 0.08)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(217, 45, 32, 0.1)',
                        color: '#b42318',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '2px',
                      }}
                    >
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </span>
                    <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.55, color: 'var(--color-roles-on-surface-variant)' }}>
                      <strong style={{ color: 'var(--color-roles-on-surface)' }}>Scattered school answers:</strong>{' '}
                      Parents wait on phone calls or dig through messages for closing times, uniform rules, and term dates.
                    </p>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'flex-start',
                      padding: '16px 0',
                      borderBottom: '1px solid rgba(217, 45, 32, 0.08)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(217, 45, 32, 0.1)',
                        color: '#b42318',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '2px',
                      }}
                    >
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </span>
                    <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.55, color: 'var(--color-roles-on-surface-variant)' }}>
                      <strong style={{ color: 'var(--color-roles-on-surface)' }}>Repeated front-desk calls:</strong>{' '}
                      School staff spend hours answering the same daily enquiries instead of focusing on students.
                    </p>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'flex-start',
                      padding: '16px 0 0 0',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(217, 45, 32, 0.1)',
                        color: '#b42318',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '2px',
                      }}
                    >
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </span>
                    <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.55, color: 'var(--color-roles-on-surface-variant)' }}>
                      <strong style={{ color: 'var(--color-roles-on-surface)' }}>Delayed record visibility:</strong>{' '}
                      Guardians lack one reliable place to check daily attendance, arrival confirmations, and fee balances.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: With SchoolPass (elevated primary-accented card) */}
              <div
                style={{
                  backgroundColor: 'var(--color-roles-surface)',
                  border: '1px solid rgba(8, 126, 139, 0.18)',
                  borderTop: '3px solid var(--color-roles-primary)',
                  borderRadius: '20px',
                  padding: '24px',
                  boxShadow: '0 14px 34px rgba(8, 126, 139, 0.09)',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    paddingBottom: '16px',
                    borderBottom: '1px solid rgba(8, 126, 139, 0.1)',
                  }}
                >
                  <h3
                    style={{
                      fontFamily: 'var(--typography-title-medium-fontfamily)',
                      fontSize: '16px',
                      fontWeight: 700,
                      color: 'var(--color-roles-on-surface)',
                      margin: 0,
                    }}
                  >
                    With SchoolPass
                  </h3>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      color: 'var(--color-roles-primary)',
                      backgroundColor: 'rgba(8, 126, 139, 0.1)',
                      padding: '3px 10px',
                      borderRadius: '999px',
                    }}
                  >
                    One Place
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div
                    style={{
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'flex-start',
                      padding: '16px 0',
                      borderBottom: '1px solid rgba(8, 126, 139, 0.08)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(8, 126, 139, 0.12)',
                        color: 'var(--color-roles-primary)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '2px',
                      }}
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                    <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.55, color: 'var(--color-roles-on-surface-variant)' }}>
                      <strong style={{ color: 'var(--color-roles-on-surface)' }}>School-approved answers:</strong>{' '}
                      Parents get fast, accurate responses drawn strictly from information approved by school staff.
                    </p>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'flex-start',
                      padding: '16px 0',
                      borderBottom: '1px solid rgba(8, 126, 139, 0.08)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(8, 126, 139, 0.12)',
                        color: 'var(--color-roles-primary)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '2px',
                      }}
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                    <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.55, color: 'var(--color-roles-on-surface-variant)' }}>
                      <strong style={{ color: 'var(--color-roles-on-surface)' }}>Clear student records:</strong>{' '}
                      Verified guardians can view official attendance, morning arrival confirmations, and fee balances anytime.
                    </p>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'flex-start',
                      padding: '16px 0 0 0',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(8, 126, 139, 0.12)',
                        color: 'var(--color-roles-primary)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '2px',
                      }}
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                    <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.55, color: 'var(--color-roles-on-surface-variant)' }}>
                      <strong style={{ color: 'var(--color-roles-on-surface)' }}>Privacy by design:</strong>{' '}
                      Public school information and private student records remain strictly separated at every step.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. What We Believe */}
        <section
          aria-labelledby="what-we-believe-heading"
          style={{
            width: '100%',
            padding: '44px 0',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
            <div
              style={{
                maxWidth: '620px',
                margin: '0 auto',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: '6px',
              }}
            >
              <h2
                id="what-we-believe-heading"
                style={{
                  fontFamily: 'var(--typography-headline-small-fontfamily)',
                  fontSize: 'var(--typography-headline-small-fontsize)',
                  fontWeight: 600,
                  letterSpacing: '-0.02em',
                  color: 'var(--color-roles-on-surface)',
                  margin: 0,
                }}
              >
                What We Believe
              </h2>
              <p
                style={{
                  fontFamily: 'var(--typography-body-medium-fontfamily)',
                  fontSize: 'var(--typography-body-medium-fontsize)',
                  color: 'var(--color-roles-on-surface-variant)',
                  margin: 0,
                  lineHeight: 1.55,
                }}
              >
                Six practical principles guide how every part of SchoolPass is built.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '20px',
              }}
            >
              {PRINCIPLES.map((item) => (
                <div
                  key={item.title}
                  className="sp-about-card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span
                      aria-hidden="true"
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '12px',
                        backgroundColor: 'rgba(8, 126, 139, 0.08)',
                        color: 'var(--color-roles-primary)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {item.icon}
                    </span>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        color: 'rgba(8, 126, 139, 0.55)',
                        letterSpacing: '0.05em',
                      }}
                    >
                      {item.number}
                    </span>
                  </div>
                  <h3
                    style={{
                      fontFamily: 'var(--typography-title-medium-fontfamily)',
                      fontSize: '16.5px',
                      fontWeight: 700,
                      color: 'var(--color-roles-on-surface)',
                      margin: 0,
                    }}
                  >
                    {item.title}
                  </h3>
                  <p
                    style={{
                      fontFamily: 'var(--typography-body-medium-fontfamily)',
                      fontSize: '14px',
                      lineHeight: 1.55,
                      color: 'var(--color-roles-on-surface-variant)',
                      margin: 0,
                    }}
                  >
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Our Approach */}
        <section
          aria-labelledby="our-approach-heading"
          style={{
            width: '100%',
            padding: '44px 0',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              background:
                'linear-gradient(180deg, rgba(240, 249, 250, 0.9) 0%, rgba(8, 126, 139, 0.045) 100%)',
              border: '1px solid rgba(8, 126, 139, 0.1)',
              borderRadius: '24px',
              padding: '36px 28px',
              display: 'flex',
              flexDirection: 'column',
              gap: '28px',
            }}
          >
            <div
              style={{
                maxWidth: '640px',
                margin: '0 auto',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: '8px',
              }}
            >
              <h2
                id="our-approach-heading"
                style={{
                  fontFamily: 'var(--typography-headline-small-fontfamily)',
                  fontSize: 'var(--typography-headline-small-fontsize)',
                  fontWeight: 600,
                  letterSpacing: '-0.02em',
                  color: 'var(--color-roles-on-surface)',
                  margin: 0,
                }}
              >
                Our Approach
              </h2>
              <p
                style={{
                  fontFamily: 'var(--typography-body-medium-fontfamily)',
                  fontSize: '14.5px',
                  lineHeight: 1.65,
                  color: 'var(--color-roles-on-surface-variant)',
                  margin: 0,
                }}
              >
                SchoolPass works directly with participating schools rather than as an open public directory. Each school configures its own academic terms, approved information, and authorised staff.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: '18px',
              }}
            >
              {APPROACH_PILLARS.map((pillar) => (
                <div
                  key={pillar.title}
                  className="sp-approach-card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '12px',
                        backgroundColor: 'rgba(8, 126, 139, 0.09)',
                        color: 'var(--color-roles-primary)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {pillar.icon}
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        color: 'var(--color-roles-primary)',
                        backgroundColor: 'rgba(8, 126, 139, 0.08)',
                        padding: '3px 10px',
                        borderRadius: '999px',
                      }}
                    >
                      {pillar.tag}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <h3
                      style={{
                        fontFamily: 'var(--typography-title-medium-fontfamily)',
                        fontSize: '16px',
                        fontWeight: 700,
                        color: 'var(--color-roles-on-surface)',
                        margin: 0,
                      }}
                    >
                      {pillar.title}
                    </h3>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '13.5px',
                        lineHeight: 1.6,
                        color: 'var(--color-roles-on-surface-variant)',
                      }}
                    >
                      {pillar.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Closing CTA */}
        <section
          aria-labelledby="about-cta-heading"
          style={{
            width: '100%',
            padding: '44px 0 56px 0',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              position: 'relative',
              overflow: 'hidden',
              borderRadius: '24px',
              padding: '56px 28px',
              background:
                'linear-gradient(135deg, #052e33 0%, #074e56 50%, #096b76 100%)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              boxShadow: '0 22px 48px rgba(5, 46, 51, 0.22)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: '24px',
            }}
          >
            {/* Subtle masked architectural grid */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                backgroundImage:
                  'linear-gradient(to right, rgba(255, 255, 255, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.06) 1px, transparent 1px)',
                backgroundSize: '36px 36px',
                maskImage:
                  'radial-gradient(ellipse 75% 75% at 50% 50%, #000 35%, transparent 100%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 75% 75% at 50% 50%, #000 35%, transparent 100%)',
                pointerEvents: 'none',
                zIndex: 0,
              }}
            />

            {/* Soft aurora corner highlights */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: '-90px',
                right: '-60px',
                width: '320px',
                height: '320px',
                borderRadius: '999px',
                background:
                  'radial-gradient(circle, rgba(45, 212, 191, 0.26) 0%, rgba(45, 212, 191, 0) 68%)',
                pointerEvents: 'none',
                zIndex: 0,
              }}
            />
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                bottom: '-110px',
                left: '-70px',
                width: '340px',
                height: '340px',
                borderRadius: '999px',
                background:
                  'radial-gradient(circle, rgba(56, 189, 248, 0.18) 0%, rgba(56, 189, 248, 0) 68%)',
                pointerEvents: 'none',
                zIndex: 0,
              }}
            />

            <div
              style={{
                position: 'relative',
                zIndex: 1,
                maxWidth: '560px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '3px 10px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  color: '#ccfbf1',
                  fontSize: '11px',
                  fontWeight: 600,
                  letterSpacing: '0.03em',
                }}
              >
                One Place for Schools &amp; Families
              </span>

              <h2
                id="about-cta-heading"
                style={{
                  fontFamily: 'var(--typography-headline-small-fontfamily)',
                  fontSize: 'var(--typography-headline-small-fontsize)',
                  fontWeight: 600,
                  color: '#ffffff',
                  margin: 0,
                  letterSpacing: '-0.02em',
                }}
              >
                Ready to explore SchoolPass?
              </h2>
              <p
                style={{
                  fontFamily: 'var(--typography-body-medium-fontfamily)',
                  fontSize: '15.5px',
                  color: 'rgba(236, 254, 255, 0.86)',
                  margin: 0,
                  lineHeight: 1.6,
                }}
              >
                Whether you are a parent checking daily school updates or a school leader looking to streamline family communication, everything starts in one place.
              </p>
            </div>

            <div
              style={{
                position: 'relative',
                zIndex: 1,
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '12px',
              }}
            >
              <Link
                href="/"
                className="sp-dark-btn-secondary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  border: '1px solid rgba(255, 255, 255, 0.28)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  color: '#ffffff',
                  fontFamily: 'var(--typography-label-large-fontfamily)',
                  fontSize: '14px',
                  fontWeight: 600,
                  padding: '12px 24px',
                  textDecoration: 'none',
                  borderRadius: '999px',
                }}
              >
                For Parents (Home)
              </Link>
              <Link
                href="/for-schools"
                className="sp-dark-cta-primary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  backgroundColor: '#ffffff',
                  color: '#052e33',
                  fontFamily: 'var(--typography-label-large-fontfamily)',
                  fontSize: '14px',
                  fontWeight: 600,
                  padding: '12px 14px 12px 24px',
                  boxShadow: '0 10px 24px rgba(0, 20, 24, 0.24)',
                  textDecoration: 'none',
                  borderRadius: '999px',
                }}
              >
                <span>For Schools</span>
                <span className="sp-dark-cta-arrow" aria-hidden="true">
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
      <LandingHelpModal
        whatsappNumber={supportContacts?.supportWhatsapp ?? undefined}
        schoolEmail={supportContacts?.supportEmail || undefined}
      />
    </div>
  );
}
