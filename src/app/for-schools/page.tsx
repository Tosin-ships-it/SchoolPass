import type { Metadata } from 'next';
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { getPublicSupportContacts } from '@/lib/attendance/calendar';
import { LandingHelpModal } from '../LandingHelpModal';
import { PublicFooter, PublicHeader, PublicSiteStyles } from '../PublicSiteChrome';
import { SchoolPillarsSection } from './SchoolPillarsSection';
import { SchoolParticipationSteps } from './SchoolParticipationSteps';
import { SchoolEnquiryForm } from './SchoolEnquiryForm';
import { EnquiryWatcherMascot } from './EnquiryWatcherMascot';

export const metadata: Metadata = {
  title: 'For Schools | SchoolPass',
  description:
    'Discover how SchoolPass helps school owners and administrators manage approved school information, verify guardians, streamline gate arrivals, and support parents.',
};

const SCHOOL_CAPABILITIES = [
  {
    pill: 'Knowledge Base',
    title: 'Approved School Information',
    detail:
      'Publish and update official school policies, term dates, uniform guidelines, and schedules in one managed knowledge base.',
    icon: (
      <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
        <defs>
          <linearGradient id="fs-3d-book" x1="7" y1="7" x2="33" y2="33" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2dd4bf" />
            <stop offset="100%" stopColor="#087e8b" />
          </linearGradient>
        </defs>
        <rect x="9" y="8" width="22" height="26" rx="4" fill="#004f57" opacity="0.2" transform="translate(0, 2)" />
        <rect x="9" y="7" width="22" height="26" rx="4" fill="url(#fs-3d-book)" />
        <rect x="12" y="7" width="3" height="26" fill="#004f57" opacity="0.2" />
        <line x1="18" y1="15" x2="27" y2="15" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="18" y1="20" x2="27" y2="20" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
        <line x1="18" y1="25" x2="24" y2="25" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
      </svg>
    ),
  },
  {
    pill: 'Enquiries & Escalation',
    title: 'Parent Enquiries & Escalation',
    detail:
      'Parents get answers grounded exclusively in your approved information, with unanswered questions routed to your Front Desk Officer on WhatsApp.',
    icon: (
      <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
        <defs>
          <linearGradient id="fs-3d-chat" x1="6" y1="8" x2="34" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#087e8b" />
          </linearGradient>
        </defs>
        <path
          d="M8 12.5A4.5 4.5 0 0 1 12.5 8h15A4.5 4.5 0 0 1 32 12.5v11A4.5 4.5 0 0 1 27.5 28H17l-6.5 4.5V28H12.5A4.5 4.5 0 0 1 8 23.5v-11z"
          fill="#004f57"
          opacity="0.2"
          transform="translate(0, 2)"
        />
        <path
          d="M8 11.5A4.5 4.5 0 0 1 12.5 7h15A4.5 4.5 0 0 1 32 11.5v11A4.5 4.5 0 0 1 27.5 27H17l-6.5 4.5V27H12.5A4.5 4.5 0 0 1 8 22.5v-11z"
          fill="url(#fs-3d-chat)"
        />
        <circle cx="15.5" cy="17" r="1.8" fill="#ffffff" />
        <circle cx="20" cy="17" r="1.8" fill="#ffffff" />
        <circle cx="24.5" cy="17" r="1.8" fill="#ffffff" />
      </svg>
    ),
  },
  {
    pill: 'Student Intake',
    title: 'Student Records & Numbers',
    detail:
      'Issue official institutional Student Numbers during intake and maintain clear enrollment, attendance, and fee visibility per student.',
    icon: (
      <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
        <defs>
          <linearGradient id="fs-3d-id" x1="6" y1="9" x2="34" y2="31" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#087e8b" />
          </linearGradient>
        </defs>
        <rect x="6.5" y="10" width="27" height="21" rx="4.5" fill="#004f57" opacity="0.2" transform="translate(0, 2)" />
        <rect x="6.5" y="9" width="27" height="21" rx="4.5" fill="url(#fs-3d-id)" />
        <circle cx="14.5" cy="18.5" r="3" fill="#ffffff" />
        <path d="M10.5 25.5c.8-2.2 2.4-3.2 4-3.2s3.2 1 4 3.2" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        <line x1="21.5" y1="16.5" x2="29" y2="16.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="21.5" y1="21.5" x2="27" y2="21.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
      </svg>
    ),
  },
  {
    pill: 'Attendance',
    title: 'Daily Attendance Tracking',
    detail:
      'Staff-recorded attendance remains the school’s source of truth for the configured academic term and session.',
    icon: (
      <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
        <defs>
          <linearGradient id="fs-3d-cal" x1="7" y1="8" x2="33" y2="33" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2dd4bf" />
            <stop offset="100%" stopColor="#087e8b" />
          </linearGradient>
        </defs>
        <rect x="7" y="10" width="26" height="23" rx="4.5" fill="#004f57" opacity="0.2" transform="translate(0, 2)" />
        <rect x="7" y="9" width="26" height="23" rx="4.5" fill="url(#fs-3d-cal)" />
        <rect x="13" y="6" width="2.8" height="6" rx="1.4" fill="#004f57" />
        <rect x="24.2" y="6" width="2.8" height="6" rx="1.4" fill="#004f57" />
        <line x1="7" y1="16" x2="33" y2="16" stroke="#ffffff" strokeWidth="1.6" opacity="0.4" />
        <path d="m14.5 23.5 3.5 3.5 7.5-7.5" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    pill: 'Gate Arrival',
    title: 'Morning Arrival Confirmations',
    detail:
      'Display a daily gate QR and manual code at the school entrance so parents can confirm drop-off separately without overwriting official attendance.',
    icon: (
      <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
        <defs>
          <linearGradient id="fs-3d-qr" x1="7" y1="7" x2="33" y2="33" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#087e8b" />
          </linearGradient>
        </defs>
        <rect x="7.5" y="8" width="25" height="25" rx="5" fill="#004f57" opacity="0.2" transform="translate(0, 2)" />
        <rect x="7.5" y="7" width="25" height="25" rx="5" fill="url(#fs-3d-qr)" />
        <rect x="12" y="11.5" width="6.5" height="6.5" rx="1.4" stroke="#ffffff" strokeWidth="2" />
        <rect x="21.5" y="11.5" width="6.5" height="6.5" rx="1.4" stroke="#ffffff" strokeWidth="2" />
        <rect x="12" y="21" width="6.5" height="6.5" rx="1.4" stroke="#ffffff" strokeWidth="2" />
        <rect x="22.5" y="22" width="4.5" height="4.5" rx="1" fill="#ffffff" />
      </svg>
    ),
  },
  {
    pill: 'Fee Ledger',
    title: 'Fee Visibility & Payment Verification',
    detail:
      'Share current fee balances in Nigerian Naira, accept verified Flutterwave payments, and record or verify offline transfers through staff workflows.',
    icon: (
      <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
        <defs>
          <linearGradient id="fs-3d-pay" x1="6" y1="10" x2="34" y2="31" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#087e8b" />
          </linearGradient>
        </defs>
        <rect x="6.5" y="11" width="27" height="19" rx="4.5" fill="#004f57" opacity="0.2" transform="translate(0, 2)" />
        <rect x="6.5" y="10" width="27" height="19" rx="4.5" fill="url(#fs-3d-pay)" />
        <rect x="6.5" y="15" width="27" height="4" fill="#ffffff" opacity="0.28" />
        <rect x="10.5" y="22.5" width="8" height="2.6" rx="1.3" fill="#ffffff" />
        <circle cx="27.5" cy="23.5" r="2.5" fill="#ffffff" opacity="0.9" />
      </svg>
    ),
  },
];

export default async function ForSchoolsPage() {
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
      <PublicHeader session={session} activePath="/for-schools" showSectionLinks={false} />

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', width: '100%' }}>
        {/* 1. Hero */}
        <section
          aria-labelledby="for-schools-heading"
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
                For School Owners &amp; Administrators
              </span>
              <h1
                id="for-schools-heading"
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
                Keep parents informed,{' '}
                <span style={{ color: 'var(--color-roles-primary)' }}>
                  on your school&apos;s terms.
                </span>
              </h1>
              <p
                style={{
                  fontFamily: 'var(--typography-body-large-fontfamily)',
                  fontSize: '15.5px',
                  lineHeight: 1.6,
                  color: 'var(--color-roles-on-surface-variant)',
                  maxWidth: '470px',
                  margin: 0,
                }}
              >
                Give families one trusted portal for approved school information, verified attendance, morning arrivals, and fee balances.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '4px' }}>
                <a
                  href="#school-enquiry"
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
                  <span>Enquire About SchoolPass</span>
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
                </a>
                <Link
                  href="/about"
                  className="sp-btn-secondary"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'var(--color-roles-surface)',
                    border: '1px solid rgba(8, 126, 139, 0.22)',
                    color: 'var(--color-roles-primary)',
                    fontFamily: 'var(--typography-label-large-fontfamily)',
                    fontSize: '14px',
                    fontWeight: 600,
                    padding: '11px 22px',
                    textDecoration: 'none',
                    borderRadius: '999px',
                  }}
                >
                  About SchoolPass
                </Link>
              </div>
            </div>

            <div
              style={{
                borderRadius: '16px',
                overflow: 'hidden',
                border: '1px solid rgba(8, 126, 139, 0.14)',
                backgroundColor: 'var(--color-roles-surface)',
                boxShadow: '0 8px 24px rgba(0, 42, 47, 0.06)',
              }}
            >
              <Image
                src="/for-schools-hero.jpg"
                alt="School principal and front-desk staff member collaborating over a laptop in a bright school office"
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

        {/* 2. What SchoolPass Offers Schools */}
        <section
          aria-labelledby="offers-schools-heading"
          style={{
            width: '100%',
            padding: '44px 0',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
            <div style={{ textAlign: 'center', maxWidth: '580px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <h2
                id="offers-schools-heading"
                style={{
                  fontFamily: 'var(--typography-headline-small-fontfamily)',
                  fontSize: 'var(--typography-headline-small-fontsize)',
                  fontWeight: 600,
                  letterSpacing: '-0.02em',
                  color: 'var(--color-roles-on-surface)',
                  margin: 0,
                }}
              >
                What SchoolPass Offers Schools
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
                Practical tools built around daily school operations and parent communication.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '16px',
              }}
            >
              {SCHOOL_CAPABILITIES.map((item) => (
                <article
                  key={item.title}
                  style={{
                    backgroundColor: 'var(--color-roles-surface)',
                    border: '1px solid rgba(8, 126, 139, 0.14)',
                    borderRadius: '16px',
                    boxShadow: '0 4px 16px rgba(0, 42, 47, 0.04)',
                    padding: '22px',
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
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '12px',
                        backgroundColor: 'rgba(8, 126, 139, 0.08)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 700,
                        color: 'var(--color-roles-primary)',
                        backgroundColor: 'rgba(8, 126, 139, 0.06)',
                      }}
                    >
                      {item.pill}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <h3
                      style={{
                        fontFamily: 'var(--typography-title-large-fontfamily)',
                        fontSize: '17px',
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
                        fontSize: '13.5px',
                        lineHeight: 1.55,
                        color: 'var(--color-roles-on-surface-variant)',
                        margin: 0,
                      }}
                    >
                      {item.detail}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Operational Benefits & 4. Privacy and Control */}
        <SchoolPillarsSection />

        {/* 5. How School Participation Works */}
        <SchoolParticipationSteps />

        {/* 6. Enquiry CTA */}
        <section
          id="school-enquiry"
          aria-labelledby="school-enquiry-heading"
          style={{
            width: '100%',
            padding: '44px 0 56px 0',
            boxSizing: 'border-box',
          }}
        >
          <EnquiryWatcherMascot>
            <div
              style={{
                backgroundColor: 'var(--color-roles-surface)',
                border: '1px solid rgba(8, 126, 139, 0.18)',
                borderRadius: '18px',
                padding: '28px',
                boxShadow: '0 8px 24px rgba(0, 42, 47, 0.06)',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignSelf: 'flex-start',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(8, 126, 139, 0.08)',
                    color: 'var(--color-roles-primary)',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                >
                  School Onboarding
                </span>
                <h2
                  id="school-enquiry-heading"
                  style={{
                    fontFamily: 'var(--typography-headline-small-fontfamily)',
                    fontSize: 'var(--typography-headline-small-fontsize)',
                    fontWeight: 600,
                    letterSpacing: '-0.02em',
                    color: 'var(--color-roles-on-surface)',
                    margin: 0,
                  }}
                >
                  Enquire About SchoolPass
                </h2>
                <p
                  style={{
                    fontFamily: 'var(--typography-body-medium-fontfamily)',
                    fontSize: '14.5px',
                    lineHeight: 1.6,
                    color: 'var(--color-roles-on-surface-variant)',
                    margin: 0,
                  }}
                >
                  Interested in bringing SchoolPass to your school? Share your school&apos;s details below and we will follow up with you.
                </p>
              </div>

              <SchoolEnquiryForm />
            </div>
          </EnquiryWatcherMascot>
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
