import type { Metadata } from 'next';
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { getOperationalSettings } from './(staff)/settings/actions';
import { LandingHelpModal } from './LandingHelpModal';
import { LandingFaqAccordion } from './LandingFaqAccordion';

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://schoolpass.ng';

export const metadata: Metadata = {
  title: 'SchoolPass',
  description: 'Private school parent portal',
  alternates: {
    canonical: baseUrl,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: 'website',
    url: baseUrl,
    title: 'SchoolPass',
    description: 'Private school parent portal',
    siteName: 'SchoolPass',
    locale: 'en_NG',
  },
  twitter: {
    card: 'summary',
    title: 'SchoolPass',
    description: 'Private school parent portal',
  },
};

function PrivacyView() {
  return (
    <div
      style={{
        width: '100%',
        padding: '40px 0 64px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ marginBottom: '20px' }}>
        <Link
          href="/"
          className="sp-text-link"
          aria-label="Back to home page"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            color: 'var(--color-roles-primary)',
            textDecoration: 'none',
            fontWeight: 600,
            fontFamily: 'var(--typography-label-large-fontfamily)',
            fontSize: 'var(--typography-label-large-fontsize)',
          }}
        >
          &larr; Back to Home
        </Link>
      </div>
      <article
        className="sp-card"
        aria-label="Privacy Policy"
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          boxShadow: 'var(--effect-soft-shadow)',
          padding: '40px 32px',
          borderRadius: '0.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        <div>
          <div
            style={{
              fontFamily: 'var(--typography-label-medium-fontfamily)',
              fontSize: 'var(--typography-label-medium-fontsize)',
              fontWeight: 700,
              color: 'var(--color-roles-primary)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginBottom: '8px',
            }}
          >
            Legal &amp; Compliance
          </div>
          <h1
            style={{
              fontFamily: 'var(--typography-display-small-fontfamily)',
              fontSize: 'var(--typography-headline-large-fontsize)',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface)',
              margin: 0,
              lineHeight: 1.25,
            }}
          >
            Privacy Policy
          </h1>
          <p
            style={{
              fontSize: 'var(--typography-body-small-fontsize)',
              color: 'var(--color-roles-on-surface-variant)',
              marginTop: '8px',
              marginBottom: 0,
            }}
          >
            Effective Date: October 2026 &bull; Governing Law: Nigeria Data Protection Act (NDPA) 2023
          </p>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--color-roles-outline-variant)', margin: 0 }} />

        <section style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h2 style={{ fontSize: 'var(--typography-title-large-fontsize)', fontWeight: 600, color: 'var(--color-roles-on-surface)', margin: 0 }}>
            1. Introduction &amp; Scope
          </h2>
          <p style={{ lineHeight: 1.7, margin: 0, color: 'var(--color-roles-on-surface-variant)' }}>
            SchoolPass provides a dedicated private web portal for registered parents, guardians, and verified school staff. Our mission is to provide one secure, direct place for parents to ask school questions, view verified student records, confirm morning gate arrival, pay school fees, and reach the school office.
          </p>
          <p style={{ lineHeight: 1.7, margin: 0, color: 'var(--color-roles-on-surface-variant)' }}>
            We protect user privacy and student educational data in strict compliance with the <strong>Nigeria Data Protection Act (NDPA) 2023</strong> and the <strong>Nigeria Data Protection Regulation (NDPR)</strong>.
          </p>
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h2 style={{ fontSize: 'var(--typography-title-large-fontsize)', fontWeight: 600, color: 'var(--color-roles-on-surface)', margin: 0 }}>
            2. Principles of Lawful Processing
          </h2>
          <p style={{ lineHeight: 1.7, margin: 0, color: 'var(--color-roles-on-surface-variant)' }}>
            In accordance with Section 24 of the NDPA 2023, data processing follows core statutory principles:
          </p>
          <ul style={{ paddingLeft: '24px', lineHeight: 1.7, margin: 0, color: 'var(--color-roles-on-surface-variant)' }}>
            <li><strong>Lawfulness &amp; Transparency:</strong> Information is collected only for legitimate educational and administrative purposes.</li>
            <li><strong>Purpose Limitation:</strong> Personal data is processed solely for school communication, attendance verification, and fee reconciliation.</li>
            <li><strong>Data Minimization:</strong> Only data strictly necessary for portal functionality is stored.</li>
            <li><strong>Integrity &amp; Confidentiality:</strong> Robust technical controls prevent unauthorized disclosure or access.</li>
          </ul>
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h2 style={{ fontSize: 'var(--typography-title-large-fontsize)', fontWeight: 600, color: 'var(--color-roles-on-surface)', margin: 0 }}>
            3. Strict Structural Boundary: AI &amp; Private Child Records
          </h2>
          <p style={{ lineHeight: 1.7, margin: 0, color: 'var(--color-roles-on-surface-variant)' }}>
            The primary architectural guarantee of SchoolPass is the absolute structural segregation between public school information and private child records:
          </p>
          <ul style={{ paddingLeft: '24px', lineHeight: 1.7, margin: 0, color: 'var(--color-roles-on-surface-variant)' }}>
            <li>Our automated answering pipeline (&quot;Ask the School&quot;) reads exclusively from approved, general school documentation (calendars, uniform policies, closing times).</li>
            <li><strong>No student record, fee balance, payment reference, attendance figure, or guardian detail is ever shared with or processed by artificial intelligence models.</strong></li>
            <li>All private student records are retrieved directly from the primary relational database only after verifying server-side guardian authorization.</li>
          </ul>
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h2 style={{ fontSize: 'var(--typography-title-large-fontsize)', fontWeight: 600, color: 'var(--color-roles-on-surface)', margin: 0 }}>
            4. Child Data Protection &amp; Guardian Linking
          </h2>
          <p style={{ lineHeight: 1.7, margin: 0, color: 'var(--color-roles-on-surface-variant)' }}>
            In compliance with Section 31 of the NDPA 2023 regarding child data protection:
          </p>
          <ul style={{ paddingLeft: '24px', lineHeight: 1.7, margin: 0, color: 'var(--color-roles-on-surface-variant)' }}>
            <li><strong>No parent self-service linking exists.</strong> Parent-student links can only be authorized and created by designated School Staff or Administrators.</li>
            <li>Every access request to a child&apos;s record undergoes independent server-side verification that the authenticated user possesses an active guardian link.</li>
          </ul>
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h2 style={{ fontSize: 'var(--typography-title-large-fontsize)', fontWeight: 600, color: 'var(--color-roles-on-surface)', margin: 0 }}>
            5. Financial Data &amp; Electronic Payments
          </h2>
          <p style={{ lineHeight: 1.7, margin: 0, color: 'var(--color-roles-on-surface-variant)' }}>
            Fee payments in Nigerian Naira (NGN) are processed through Flutterwave, a PCI-DSS certified and CBN-licensed payment partner. SchoolPass does not store credit or debit card numbers on its servers. Fee balances update exclusively after cryptographic server-side payment verification.
          </p>
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h2 style={{ fontSize: 'var(--typography-title-large-fontsize)', fontWeight: 600, color: 'var(--color-roles-on-surface)', margin: 0 }}>
            6. Retention &amp; Data Subject Rights
          </h2>
          <p style={{ lineHeight: 1.7, margin: 0, color: 'var(--color-roles-on-surface-variant)' }}>
            Official attendance and financial audit logs are retained for seven (7) years in compliance with Nigerian school audit and NDPR regulations. Under Part V of the NDPA 2023, data subjects retain the right to request access, rectification, or restriction of their personal data, or to lodge inquiries with the <strong>Nigeria Data Protection Commission (NDPC)</strong>.
          </p>
        </section>
      </article>
    </div>
  );
}

function TermsView() {
  return (
    <div
      style={{
        width: '100%',
        padding: '40px 0 64px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ marginBottom: '20px' }}>
        <Link
          href="/"
          className="sp-text-link"
          aria-label="Back to home page"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            color: 'var(--color-roles-primary)',
            textDecoration: 'none',
            fontWeight: 600,
            fontFamily: 'var(--typography-label-large-fontfamily)',
            fontSize: 'var(--typography-label-large-fontsize)',
          }}
        >
          &larr; Back to Home
        </Link>
      </div>
      <article
        className="sp-card"
        aria-label="Terms of Service"
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          boxShadow: 'var(--effect-soft-shadow)',
          padding: '40px 32px',
          borderRadius: '0.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        <div>
          <div
            style={{
              fontFamily: 'var(--typography-label-medium-fontfamily)',
              fontSize: 'var(--typography-label-medium-fontsize)',
              fontWeight: 700,
              color: 'var(--color-roles-primary)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginBottom: '8px',
            }}
          >
            Terms &amp; Conditions
          </div>
          <h1
            style={{
              fontFamily: 'var(--typography-display-small-fontfamily)',
              fontSize: 'var(--typography-headline-large-fontsize)',
              fontWeight: 700,
              color: 'var(--color-roles-on-surface)',
              margin: 0,
              lineHeight: 1.25,
            }}
          >
            Terms of Service
          </h1>
          <p
            style={{
              fontSize: 'var(--typography-body-small-fontsize)',
              color: 'var(--color-roles-on-surface-variant)',
              marginTop: '8px',
              marginBottom: 0,
            }}
          >
            Effective Date: October 2026 &bull; Governing Law: Laws of the Federal Republic of Nigeria
          </p>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--color-roles-outline-variant)', margin: 0 }} />

        <section style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h2 style={{ fontSize: 'var(--typography-title-large-fontsize)', fontWeight: 600, color: 'var(--color-roles-on-surface)', margin: 0 }}>
            1. Acceptance of Terms
          </h2>
          <p style={{ lineHeight: 1.7, margin: 0, color: 'var(--color-roles-on-surface-variant)' }}>
            By registering, logging in, or using SchoolPass, you agree to these Terms of Service under the laws of the Federal Republic of Nigeria. SchoolPass is a private single-school platform intended solely for authorized parents, legal guardians, and school staff.
          </p>
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h2 style={{ fontSize: 'var(--typography-title-large-fontsize)', fontWeight: 600, color: 'var(--color-roles-on-surface)', margin: 0 }}>
            2. Account Registration &amp; Student Linkage
          </h2>
          <p style={{ lineHeight: 1.7, margin: 0, color: 'var(--color-roles-on-surface-variant)' }}>
            Users must provide accurate information. Under the <strong>Cybercrimes (Prohibition, Prevention, etc.) Act 2015</strong> and <strong>NDPA 2023</strong>, claiming or attempting to access student records without verified authorization is prohibited. Student links are created solely by school staff following verified identity confirmation.
          </p>
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h2 style={{ fontSize: 'var(--typography-title-large-fontsize)', fontWeight: 600, color: 'var(--color-roles-on-surface)', margin: 0 }}>
            3. Attendance as Source of Truth
          </h2>
          <p style={{ lineHeight: 1.7, margin: 0, color: 'var(--color-roles-on-surface-variant)' }}>
            Staff-recorded daily attendance is the official legal source of truth. Gate arrival confirmations made by parents via morning QR codes or manual codes serve as auxiliary drop-off logs and do not override official staff attendance marks.
          </p>
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h2 style={{ fontSize: 'var(--typography-title-large-fontsize)', fontWeight: 600, color: 'var(--color-roles-on-surface)', margin: 0 }}>
            4. Fee Obligations &amp; Payments
          </h2>
          <p style={{ lineHeight: 1.7, margin: 0, color: 'var(--color-roles-on-surface-variant)' }}>
            All fees are denominated in Nigerian Naira (NGN) and payable through Flutterwave. In accordance with Central Bank of Nigeria (CBN) regulations, fee balances decrement only after cryptographic server-side and webhook confirmation. Artificial intelligence is never permitted to calculate or state fee balances.
          </p>
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h2 style={{ fontSize: 'var(--typography-title-large-fontsize)', fontWeight: 600, color: 'var(--color-roles-on-surface)', margin: 0 }}>
            5. AI Answers &amp; WhatsApp Office Escalation
          </h2>
          <p style={{ lineHeight: 1.7, margin: 0, color: 'var(--color-roles-on-surface-variant)' }}>
            &quot;Ask the School&quot; offers fast reference answers from approved literature but does not replace formal administrative circulars. Complex or unanswered queries escalate directly to the school Front Desk Officer on WhatsApp.
          </p>
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h2 style={{ fontSize: 'var(--typography-title-large-fontsize)', fontWeight: 600, color: 'var(--color-roles-on-surface)', margin: 0 }}>
            6. Governing Law &amp; Dispute Resolution
          </h2>
          <p style={{ lineHeight: 1.7, margin: 0, color: 'var(--color-roles-on-surface-variant)' }}>
            These Terms are governed by the laws of the <strong>Federal Republic of Nigeria</strong>. Disputes shall be resolved through good-faith mediation with school leadership before submission to Nigerian courts of competent jurisdiction.
          </p>
        </section>
      </article>
    </div>
  );
}

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<{ view?: string }>;
}) {
  const session = await getSession();
  const resolvedParams = searchParams ? await searchParams : undefined;
  const currentView = resolvedParams?.view;

  return (
    <div
      style={{
        minHeight: '100dvh',
        width: '100%',
        maxWidth: '1040px',
        margin: '0 auto',
        padding: '0 20px',
        boxSizing: 'border-box',
        backgroundColor: 'var(--color-roles-background)',
        color: 'var(--color-roles-on-background)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* ========================================================
          Interactive Hover States (Design System Tokens)
          ======================================================== */}
      <style>{`
        .sp-btn-primary {
          transition: background-color 0.18s ease, box-shadow 0.18s ease, transform 0.15s ease;
        }
        .sp-btn-primary:hover {
          background-color: var(--primitives-color-palettes-primary-primary30) !important;
          box-shadow: var(--effect-medium-shadow) !important;
          transform: translateY(-1px);
        }
        .sp-btn-primary:active {
          transform: translateY(0);
          box-shadow: var(--effect-soft-shadow) !important;
        }

        .sp-btn-secondary {
          transition: background-color 0.18s ease, color 0.18s ease, box-shadow 0.18s ease, transform 0.15s ease;
        }
        .sp-btn-secondary:hover {
          background-color: var(--color-roles-surface-container-highest) !important;
          color: var(--color-roles-on-surface) !important;
          box-shadow: var(--effect-soft-shadow) !important;
          transform: translateY(-1px);
        }
        .sp-btn-secondary:active {
          transform: translateY(0);
        }

        .sp-card {
          transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.22s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.18s ease;
          border-radius: 0.5rem;
        }
        .sp-card:hover {
          transform: translateY(-3px);
          box-shadow: var(--effect-medium-shadow) !important;
          border-color: var(--color-roles-primary-fixed-dim) !important;
        }

        @keyframes spHeroFloat {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-8px);
          }
        }
        .sp-hero-visual {
          animation: spHeroFloat 5.5s ease-in-out infinite;
          will-change: transform;
        }
        .sp-hero-visual-img {
          transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .sp-hero-visual:hover .sp-hero-visual-img {
          transform: scale(1.02);
        }
        @media (prefers-reduced-motion: reduce) {
          .sp-hero-visual {
            animation: none;
          }
          .sp-hero-visual-img {
            transition: none;
          }
          .sp-hero-visual:hover .sp-hero-visual-img {
            transform: none;
          }
        }

        .sp-access-container {
          padding: 36px 32px;
          border-radius: 22px;
        }
        .sp-nav-link {
          padding: 7px 13px;
          border-radius: 999px;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-roles-on-surface-variant);
          text-decoration: none;
          transition: background-color 0.18s ease, color 0.18s ease;
        }
        .sp-nav-link:hover {
          background-color: rgba(8, 126, 139, 0.08);
          color: var(--color-roles-primary);
        }
        @media (max-width: 768px) {
          .sp-center-nav {
            display: none !important;
          }
        }

        @media (max-width: 640px) {
          .sp-access-container {
            padding: 24px 18px;
            border-radius: 16px;
          }
        }

        .sp-feature-card {
          transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1),
            box-shadow 0.28s cubic-bezier(0.16, 1, 0.3, 1),
            border-color 0.22s ease;
        }
        .sp-feature-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 14px 28px rgba(8, 126, 139, 0.12) !important;
          border-color: rgba(8, 126, 139, 0.32) !important;
        }
        .sp-feature-card:active {
          transform: translateY(-2px) scale(0.995);
        }
        .sp-feature-icon {
          transition: transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1),
            background-color 0.22s ease;
        }
        .sp-feature-card:hover .sp-feature-icon {
          transform: translateY(-3px) scale(1.08) rotate(-3deg);
          background-color: rgba(8, 126, 139, 0.14) !important;
        }
        .sp-feature-pill {
          transition: background-color 0.22s ease, transform 0.22s ease;
        }
        .sp-feature-card:hover .sp-feature-pill {
          background-color: rgba(8, 126, 139, 0.12) !important;
        }
        @media (prefers-reduced-motion: reduce) {
          .sp-feature-card,
          .sp-feature-icon,
          .sp-feature-pill {
            transition: none;
          }
          .sp-feature-card:hover,
          .sp-feature-card:active,
          .sp-feature-card:hover .sp-feature-icon {
            transform: none;
          }
        }

        .sp-cta-interactive {
          position: relative;
          overflow: hidden;
          transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1),
            box-shadow 0.24s cubic-bezier(0.16, 1, 0.3, 1),
            background-color 0.2s ease;
        }
        .sp-cta-interactive::after {
          content: "";
          position: absolute;
          top: 0;
          left: -120%;
          width: 60%;
          height: 100%;
          background: linear-gradient(
            110deg,
            transparent 0%,
            rgba(255, 255, 255, 0.28) 50%,
            transparent 100%
          );
          transition: left 0.55s cubic-bezier(0.16, 1, 0.3, 1);
          pointer-events: none;
        }
        .sp-cta-interactive:hover {
          transform: translateY(-2px);
          background-color: var(--primitives-color-palettes-primary-primary30) !important;
          box-shadow: 0 10px 24px rgba(8, 126, 139, 0.26) !important;
        }
        .sp-cta-interactive:hover::after {
          left: 140%;
        }
        .sp-cta-interactive:active {
          transform: translateY(0) scale(0.985);
          box-shadow: 0 4px 12px rgba(8, 126, 139, 0.18) !important;
        }
        .sp-cta-arrow {
          width: 28px;
          height: 28px;
          border-radius: 999px;
          background-color: rgba(255, 255, 255, 0.18);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1),
            background-color 0.2s ease;
        }
        .sp-cta-interactive:hover .sp-cta-arrow {
          transform: translateX(3px);
          background-color: rgba(255, 255, 255, 0.28);
        }
        @media (prefers-reduced-motion: reduce) {
          .sp-cta-interactive,
          .sp-cta-interactive::after,
          .sp-cta-arrow {
            transition: none;
          }
          .sp-cta-interactive:hover,
          .sp-cta-interactive:active,
          .sp-cta-interactive:hover .sp-cta-arrow {
            transform: none;
          }
          .sp-cta-interactive:hover::after {
            left: -120%;
          }
        }

        .sp-text-link {
          transition: color 0.18s ease, opacity 0.18s ease;
        }
        .sp-text-link:hover {
          color: var(--color-roles-primary) !important;
          opacity: 0.9;
        }

        /* Responsive Navigation (Desktop vs Mobile Full-Screen Slider) */
        .sp-desktop-nav {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .sp-mobile-nav {
          display: none;
        }

        .sp-hamburger-btn {
          cursor: pointer;
          user-select: none;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 42px;
          height: 42px;
          border-radius: 0.5rem;
          border: 1px solid var(--color-roles-outline-color);
          background-color: var(--color-roles-surface);
          color: var(--color-roles-on-surface);
          box-shadow: var(--effect-soft-shadow);
          transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
        }
        .sp-hamburger-btn:hover {
          background-color: var(--color-roles-surface-variant);
          border-color: var(--color-roles-primary);
        }
        .sp-hamburger-btn:active {
          transform: scale(0.96);
        }

        /* Full Screen Slider (Slides in from the right) */
        .sp-mobile-slider {
          position: fixed;
          top: 0;
          right: 0;
          bottom: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          height: 100dvh;
          background-color: var(--color-roles-surface);
          z-index: 9999;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          transform: translateX(100%);
          transition: transform 0.32s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.32s ease;
          visibility: hidden;
          pointer-events: none;
          box-sizing: border-box;
          overflow-y: auto;
        }

        #sp-mobile-slider-toggle:checked ~ .sp-mobile-slider {
          transform: translateX(0);
          visibility: visible;
          pointer-events: auto;
        }

        .sp-slider-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px;
          width: 100%;
          box-sizing: border-box;
          border-bottom: 1px solid var(--color-roles-outline-variant);
        }

        .sp-close-btn {
          cursor: pointer;
          user-select: none;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 42px;
          height: 42px;
          border-radius: 0.5rem;
          border: 1px solid var(--color-roles-outline-color);
          background-color: var(--color-roles-surface);
          color: var(--color-roles-on-surface);
          box-shadow: var(--effect-soft-shadow);
          transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.15s ease;
        }
        .sp-close-btn:hover {
          background-color: var(--color-roles-surface-variant);
          border-color: var(--color-roles-primary);
          color: var(--color-roles-primary);
        }
        .sp-close-btn:active {
          transform: scale(0.96);
        }

        .sp-slider-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px 24px;
          gap: 28px;
          text-align: center;
          box-sizing: border-box;
        }

        .sp-slider-footer {
          padding: 24px 20px;
          display: flex;
          justify-content: center;
          gap: 20px;
          border-top: 1px solid var(--color-roles-outline-variant);
          box-sizing: border-box;
        }

        .sp-nav-link {
          padding: 7px 13px;
          border-radius: 999px;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-roles-on-surface-variant);
          text-decoration: none;
          transition: background-color 0.18s ease, color 0.18s ease;
        }
        .sp-nav-link:hover {
          background-color: rgba(8, 126, 139, 0.08);
          color: var(--color-roles-primary);
        }
        @media (max-width: 768px) {
          .sp-center-nav {
            display: none !important;
          }
        }

        @media (max-width: 640px) {
          .sp-desktop-nav {
            display: none !important;
          }
          .sp-mobile-nav {
            display: block !important;
          }
        }
      `}</style>

      {/* ========================================================
          1. APPLICATION HEADER (Defines Primary Project Margins)
          ======================================================== */}
      <header
        style={{
          width: '100vw',
          marginLeft: 'calc(50% - 50vw)',
          backgroundColor: 'rgba(255, 255, 255, 0.88)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(8, 126, 139, 0.06)',
          position: 'sticky',
          top: 0,
          zIndex: 20,
          padding: '12px 0',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            maxWidth: '1040px',
            margin: '0 auto',
            padding: '0 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            width: '100%',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Link
              href="/"
              className="sp-text-link"
              style={{
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
              }}
              aria-label="SchoolPass home"
            >
              <span
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '9px',
                  backgroundColor: 'var(--color-roles-primary)',
                  color: 'var(--color-roles-on-primary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 3px 10px rgba(8, 126, 139, 0.2)',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c3 3 9 3 12 0v-5" />
                </svg>
              </span>
              <span
                style={{
                  fontFamily: 'var(--typography-title-large-fontfamily)',
                  fontSize: '19px',
                  fontWeight: 700,
                  color: 'var(--color-roles-primary)',
                  letterSpacing: '-0.02em',
                }}
              >
                SchoolPass
              </span>
            </Link>
          </div>

          {/* Center Section Links (Desktop) */}
          {currentView === 'home' && (
            <nav
              aria-label="Page sections"
              className="sp-center-nav"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <a href="#features-heading" className="sp-nav-link">
                Features
              </a>
              <a href="#onboarding-heading" className="sp-nav-link">
                How It Works
              </a>
              <a href="#faq-heading" className="sp-nav-link">
                FAQ
              </a>
            </nav>
          )}

          {/* Desktop Navigation */}
          <nav aria-label="Main Navigation" className="sp-desktop-nav">
            {session ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  style={{
                    fontFamily: 'var(--typography-body-small-fontfamily)',
                    fontSize: 'var(--typography-body-small-fontsize)',
                    color: 'var(--color-roles-on-surface-variant)',
                    display: 'none',
                  }}
                >
                  {session.user.name}
                </span>
                <Link
                  href={session.role === 'parent' ? '/ask' : '/dashboard'}
                  className="sp-cta-interactive"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'var(--color-roles-primary)',
                    color: 'var(--color-roles-on-primary)',
                    fontFamily: 'var(--typography-label-large-fontfamily)',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    padding: '9px 18px',
                    boxShadow: '0 4px 12px rgba(8, 126, 139, 0.18)',
                    textDecoration: 'none',
                    borderRadius: '999px',
                  }}
                >
                  Go to Portal
                </Link>
              </div>
            ) : (
              <>
                <Link
                  href="/auth?view=login"
                  className="sp-btn-secondary"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'transparent',
                    border: '1px solid rgba(8, 126, 139, 0.22)',
                    color: 'var(--color-roles-on-surface)',
                    fontFamily: 'var(--typography-label-large-fontfamily)',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    padding: '8px 18px',
                    textDecoration: 'none',
                    borderRadius: '999px',
                  }}
                >
                  Sign In
                </Link>
                <Link
                  href="/auth?view=register"
                  className="sp-cta-interactive"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'var(--color-roles-primary)',
                    color: 'var(--color-roles-on-primary)',
                    fontFamily: 'var(--typography-label-large-fontfamily)',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    padding: '9px 18px',
                    boxShadow: '0 4px 12px rgba(8, 126, 139, 0.18)',
                    textDecoration: 'none',
                    borderRadius: '999px',
                  }}
                >
                  Get Started
                </Link>
              </>
            )}
          </nav>

          {/* Mobile Navigation (Hamburger + Full Screen Slider) */}
          <nav aria-label="Mobile Navigation" className="sp-mobile-nav">
            <input
              type="checkbox"
              id="sp-mobile-slider-toggle"
              aria-hidden="true"
              tabIndex={-1}
              style={{ display: 'none' }}
            />

            {/* Hamburger Icon Button on Right Side */}
            <label
              htmlFor="sp-mobile-slider-toggle"
              className="sp-hamburger-btn"
              role="button"
              tabIndex={0}
              aria-label="Open navigation menu"
              aria-controls="sp-mobile-slider-drawer"
            >
              <svg
                aria-hidden="true"
                focusable="false"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
              </svg>
            </label>

            {/* Full Screen Slider (Slides in from the right) */}
            <div
              id="sp-mobile-slider-drawer"
              className="sp-mobile-slider"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation menu"
            >
              {/* Slider Header with X Close Button */}
              <div className="sp-slider-header">
                <Link
                  href="/"
                  className="sp-text-link"
                  style={{ textDecoration: 'none' }}
                  aria-label="SchoolPass home"
                >
                  <span
                    style={{
                      fontFamily: 'var(--typography-title-large-fontfamily)',
                      fontSize: 'var(--typography-title-large-fontsize)',
                      fontWeight: 700,
                      color: 'var(--color-roles-primary)',
                      letterSpacing: '-0.04em',
                    }}
                  >
                    SchoolPass
                  </span>
                </Link>

                {/* X Close Button */}
                <label
                  htmlFor="sp-mobile-slider-toggle"
                  className="sp-close-btn"
                  role="button"
                  tabIndex={0}
                  aria-label="Close navigation menu"
                >
                  <svg
                    aria-hidden="true"
                    focusable="false"
                    width="22"
                    height="22"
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
                </label>
              </div>

              {/* Slider Main Body containing Get Started button */}
              <div className="sp-slider-content">
                <div style={{ maxWidth: '320px', width: '100%', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <span
                    style={{
                      fontFamily: 'var(--typography-label-medium-fontfamily)',
                      fontSize: 'var(--typography-label-medium-fontsize)',
                      fontWeight: 700,
                      color: 'var(--color-roles-primary)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}
                  >
                    SchoolPass Portal
                  </span>
                  <p
                    style={{
                      fontFamily: 'var(--typography-headline-small-fontfamily)',
                      fontSize: 'var(--typography-headline-small-fontsize)',
                      fontWeight: 600,
                      color: 'var(--color-roles-on-surface)',
                      lineHeight: 1.3,
                      margin: 0,
                    }}
                  >
                    The school&apos;s answers. Your child&apos;s records. One place.
                  </p>
                </div>

                <div style={{ width: '100%', maxWidth: '320px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {session ? (
                    <>
                      <div
                        style={{
                          padding: '10px 16px',
                          backgroundColor: 'var(--color-roles-primary-container)',
                          color: 'var(--color-roles-on-primary-container)',
                          fontSize: 'var(--typography-label-large-fontsize)',
                          fontFamily: 'var(--typography-label-large-fontfamily)',
                          fontWeight: 500,
                          borderRadius: '0.5rem',
                        }}
                      >
                        Signed in as <strong>{session.user.name}</strong> ({session.role})
                      </div>
                      <Link
                        href={session.role === 'parent' ? '/ask' : '/dashboard'}
                        className="sp-btn-primary"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: 'var(--color-roles-primary)',
                          color: 'var(--color-roles-on-primary)',
                          fontFamily: 'var(--typography-label-large-fontfamily)',
                          fontSize: 'var(--typography-label-large-fontsize)',
                          fontWeight: 600,
                          padding: '14px 28px',
                          boxShadow: 'var(--effect-soft-shadow)',
                          textDecoration: 'none',
                          borderRadius: '0.5rem',
                          width: '100%',
                          boxSizing: 'border-box',
                        }}
                      >
                        Go to Portal &rarr;
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/auth?view=login"
                        className="sp-btn-secondary"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: 'var(--color-roles-surface-variant)',
                          color: 'var(--color-roles-on-surface-variant)',
                          fontFamily: 'var(--typography-label-large-fontfamily)',
                          fontSize: 'var(--typography-label-large-fontsize)',
                          fontWeight: 600,
                          padding: '14px 28px',
                          textDecoration: 'none',
                          borderRadius: '0.5rem',
                          width: '100%',
                          boxSizing: 'border-box',
                        }}
                      >
                        Sign In
                      </Link>
                      <Link
                        href="/auth?view=register"
                        className="sp-btn-primary"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: 'var(--color-roles-primary)',
                          color: 'var(--color-roles-on-primary)',
                          fontFamily: 'var(--typography-label-large-fontfamily)',
                          fontSize: 'var(--typography-label-large-fontsize)',
                          fontWeight: 600,
                          padding: '14px 28px',
                          boxShadow: 'var(--effect-soft-shadow)',
                          textDecoration: 'none',
                          borderRadius: '0.5rem',
                          width: '100%',
                          boxSizing: 'border-box',
                        }}
                      >
                        Get Started
                      </Link>
                      <Link
                        href="/auth?view=login"
                        className="sp-btn-secondary"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: 'var(--color-roles-surface-variant)',
                          color: 'var(--color-roles-on-surface-variant)',
                          fontFamily: 'var(--typography-label-large-fontfamily)',
                          fontSize: 'var(--typography-label-large-fontsize)',
                          fontWeight: 600,
                          padding: '14px 28px',
                          textDecoration: 'none',
                          borderRadius: '0.5rem',
                          width: '100%',
                          boxSizing: 'border-box',
                        }}
                      >
                        Staff Sign In &rarr;
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {/* Slider Footer */}
              <nav aria-label="Mobile menu legal links" className="sp-slider-footer">
                <Link
                  href="/?view=privacy"
                  className="sp-text-link"
                  style={{
                    fontSize: 'var(--typography-label-large-fontsize)',
                    fontFamily: 'var(--typography-label-large-fontfamily)',
                    color: 'var(--color-roles-on-surface-variant)',
                    textDecoration: 'none',
                    fontWeight: 500,
                  }}
                >
                  Privacy Policy
                </Link>
                <Link
                  href="/?view=terms"
                  className="sp-text-link"
                  style={{
                    fontSize: 'var(--typography-label-large-fontsize)',
                    fontFamily: 'var(--typography-label-large-fontfamily)',
                    color: 'var(--color-roles-on-surface-variant)',
                    textDecoration: 'none',
                    fontWeight: 500,
                  }}
                >
                  Terms of Service
                </Link>
              </nav>
            </div>
          </nav>
        </div>
      </header>

      {/* ========================================================
          2. MAIN CONTENT AREA (Strict Alignment to Header Margins)
          ======================================================== */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', width: '100%' }}>
        {currentView === 'privacy' ? (
          <PrivacyView />
        ) : currentView === 'terms' ? (
          <TermsView />
        ) : (
          <>
            {/* HERO SECTION */}
            <section
              aria-labelledby="hero-heading"
              style={{
                position: 'relative',
                width: '100vw',
                marginLeft: 'calc(50% - 50vw)',
                padding: '64px 0 12px 0',
                boxSizing: 'border-box',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  position: 'relative',
                  zIndex: 1,
                  maxWidth: '1040px',
                  margin: '0 auto',
                  padding: '0 20px',
                  width: '100%',
                  boxSizing: 'border-box',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    maxWidth: '960px',
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                  }}
                >
                  {/* Active Session Notice if logged in */}
                  {session && (
                    <div
                      style={{
                        marginBottom: '20px',
                        padding: '8px 16px',
                        backgroundColor: 'var(--color-roles-primary-container)',
                        color: 'var(--color-roles-on-primary-container)',
                        fontSize: 'var(--typography-label-large-fontsize)',
                        fontFamily: 'var(--typography-label-large-fontfamily)',
                        fontWeight: 500,
                      }}
                    >
                      Signed in as <strong>{session.user.name}</strong> ({session.role}) &bull;{' '}
                      <Link
                        href={session.role === 'parent' ? '/ask' : '/dashboard'}
                        className="sp-text-link"
                        style={{ textDecoration: 'underline', fontWeight: 600 }}
                      >
                        Enter Portal
                      </Link>
                    </div>
                  )}

                  <h1
                    id="hero-heading"
                    style={{
                      fontFamily: 'var(--typography-display-small-fontfamily)',
                      fontSize: 'clamp(1.625rem, 3.6vw, var(--typography-display-small-fontsize))',
                      fontWeight: 'var(--typography-display-small-fontweight)',
                      lineHeight: 1.2,
                      letterSpacing: 'var(--typography-display-small-letterspacing)',
                      color: 'var(--color-roles-on-surface)',
                      maxWidth: '760px',
                      margin: 0,
                    }}
                  >
                    Everything you{' '}
                    <span
                      style={{
                        position: 'relative',
                        display: 'inline-block',
                        padding: '0 8px',
                        backgroundColor: 'rgba(8, 126, 139, 0.12)',
                        color: 'var(--primitives-color-palettes-primary-primary20)',
                        lineHeight: 1.15,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: '-4px',
                          bottom: '-4px',
                          width: '2px',
                          backgroundColor: 'var(--color-roles-primary)',
                        }}
                      >
                        <span
                          style={{
                            position: 'absolute',
                            top: '-3.5px',
                            left: '-3px',
                            width: '8px',
                            height: '8px',
                            borderRadius: '999px',
                            backgroundColor: 'var(--color-roles-primary)',
                          }}
                        />
                      </span>
                      need
                      <span
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          right: 0,
                          top: '-4px',
                          bottom: '-4px',
                          width: '2px',
                          backgroundColor: 'var(--color-roles-primary)',
                        }}
                      >
                        <span
                          style={{
                            position: 'absolute',
                            bottom: '-3.5px',
                            right: '-3px',
                            width: '8px',
                            height: '8px',
                            borderRadius: '999px',
                            backgroundColor: 'var(--color-roles-primary)',
                          }}
                        />
                      </span>
                    </span>{' '}
                    to stay connected to your child&apos;s school.
                  </h1>

                  <p
                    style={{
                      fontFamily: 'var(--typography-body-large-fontfamily)',
                      fontSize: 'var(--typography-body-large-fontsize)',
                      fontWeight: 'var(--typography-body-large-fontweight)',
                      lineHeight: 'var(--typography-body-large-lineheight)',
                      color: 'var(--color-roles-on-surface-variant)',
                      marginTop: '16px',
                      marginBottom: '32px',
                      maxWidth: '560px',
                    }}
                  >
                    SchoolPass gives registered parents and guardians one direct place to ask school questions, view verified student attendance and fee balances, confirm morning arrival, and reach the school office.
                  </p>

                  {/* Hero Action Buttons */}
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '12px',
                      justifyContent: 'center',
                      width: '100%',
                    }}
                  >
                    <Link
                      href="/auth?view=register"
                      className="sp-cta-interactive"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '10px',
                        backgroundColor: 'var(--color-roles-primary)',
                        color: 'var(--color-roles-on-primary)',
                        fontFamily: 'var(--typography-label-large-fontfamily)',
                        fontSize: 'var(--typography-label-large-fontsize)',
                        fontWeight: 600,
                        padding: '10px 10px 10px 22px',
                        boxShadow: '0 6px 16px rgba(8, 126, 139, 0.18)',
                        textDecoration: 'none',
                        borderRadius: '999px',
                      }}
                    >
                      <span>Get Started for Free</span>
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
                  </div>
                </div>

                {/* Hero Student Visual */}
                <div
                  className="sp-hero-visual"
                  style={{
                    marginTop: '28px',
                    paddingTop: '24px',
                    width: '100%',
                    maxWidth: '560px',
                    display: 'flex',
                    justifyContent: 'center',
                  }}
                >
                  <Image
                    src="/SchoolPass_ Smarter School Days.png"
                    alt="Smiling student in school uniform holding a smartphone surrounded by floating SchoolPass cards showing Attendance Today 100% and Fee Balance ₦0.00 Settled"
                    width={1358}
                    height={1159}
                    priority
                    className="sp-hero-visual-img"
                    sizes="(max-width: 768px) calc(100vw - 40px), 560px"
                    style={{
                      width: '100%',
                      height: 'auto',
                      maxWidth: '560px',
                      display: 'block',
                      WebkitMaskImage:
                        'radial-gradient(ellipse 95% 95% at 50% 50%, #000 84%, transparent 100%)',
                      maskImage:
                        'radial-gradient(ellipse 95% 95% at 50% 50%, #000 84%, transparent 100%)',
                    }}
                  />
                </div>
              </div>
            </section>

            {/* CORE FEATURES SECTION (F-1 through F-5) */}
            <section
              aria-labelledby="features-heading"
              style={{
                width: '100%',
                padding: '24px 0 56px 0',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                gap: '24px',
              }}
            >
              <div style={{ textAlign: 'center', maxWidth: '580px', margin: '0 auto' }}>
                <h2
                  id="features-heading"
                  style={{
                    fontFamily: 'var(--typography-headline-small-fontfamily)',
                    fontSize: 'var(--typography-headline-small-fontsize)',
                    fontWeight: 'var(--typography-headline-small-fontweight)',
                    color: 'var(--color-roles-on-surface)',
                    margin: 0,
                  }}
                >
                  What SchoolPass Provides
                </h2>
                <p
                  style={{
                    fontFamily: 'var(--typography-body-medium-fontfamily)',
                    fontSize: 'var(--typography-body-medium-fontsize)',
                    color: 'var(--color-roles-on-surface-variant)',
                    margin: '6px 0 0',
                  }}
                >
                  Essential parent services defined by the school, built for simplicity and reliability.
                </p>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '16px',
                }}
              >
                {/* Ask the School */}
                <article
                  className="sp-card sp-feature-card"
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
                      className="sp-feature-icon"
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
                      <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
                        <defs>
                          <linearGradient id="sp-3d-chat-back" x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#066a75" />
                            <stop offset="100%" stopColor="#004f57" />
                          </linearGradient>
                          <linearGradient id="sp-3d-chat-front" x1="8" y1="6" x2="32" y2="30" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#2dd4bf" />
                            <stop offset="100%" stopColor="#087e8b" />
                          </linearGradient>
                        </defs>
                        <path d="M9 11c0-2.8 2.2-5 5-5h17c2.8 0 5 2.2 5 5v11c0 2.8-2.2 5-5 5H17l-6 5.5c-.6.5-1.5.1-1.5-.7V27c-.3-.8-.5-1.7-.5-2.6V11z" fill="url(#sp-3d-chat-back)" opacity="0.35" transform="translate(0, 2)" />
                        <path d="M6 10c0-2.8 2.2-5 5-5h18c2.8 0 5 2.2 5 5v11c0 2.8-2.2 5-5 5H15l-6.2 5.2c-.6.5-1.5.1-1.5-.7V25.6C6.5 24.7 6 23.4 6 22V10z" fill="url(#sp-3d-chat-front)" />
                        <path d="M11 6.2h18c2.1 0 3.8 1.5 4 3.5-.3-1.4-1.8-2.4-4-2.4H11c-2.2 0-3.7 1-4 2.4.2-2 1.9-3.5 4-3.5z" fill="#ffffff" opacity="0.4" />
                        <rect x="12" y="12.5" width="15" height="2.4" rx="1.2" fill="#ffffff" />
                        <rect x="12" y="17.5" width="10" height="2.4" rx="1.2" fill="#ffffff" opacity="0.9" />
                      </svg>
                    </span>
                    <span
                      className="sp-feature-pill"
                      style={{
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 700,
                        color: 'var(--color-roles-primary)',
                        backgroundColor: 'rgba(8, 126, 139, 0.06)',
                      }}
                    >
                      Ask the School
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
                      Direct School Answers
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
                      Quick answers to common school questions regarding calendars, uniforms, closing times, and policies, drawn strictly from approved school records.
                    </p>
                  </div>
                </article>

                {/* My Child's Records */}
                <article
                  className="sp-card sp-feature-card"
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
                      className="sp-feature-icon"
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
                      <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
                        <defs>
                          <linearGradient id="sp-3d-rec-board" x1="8" y1="7" x2="32" y2="35" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#38bdf8" />
                            <stop offset="100%" stopColor="#087e8b" />
                          </linearGradient>
                          <linearGradient id="sp-3d-rec-badge" x1="22" y1="22" x2="35" y2="35" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#34d399" />
                            <stop offset="100%" stopColor="#059669" />
                          </linearGradient>
                        </defs>
                        <rect x="9" y="9" width="22" height="27" rx="4" fill="#004f57" opacity="0.22" transform="translate(1, 2)" />
                        <rect x="8" y="7" width="22" height="27" rx="4" fill="url(#sp-3d-rec-board)" />
                        <rect x="11" y="11" width="16" height="19" rx="2" fill="#ffffff" opacity="0.94" />
                        <rect x="14" y="4.5" width="10" height="4.5" rx="2" fill="#004f57" />
                        <rect x="15.5" y="5.5" width="7" height="1.5" rx="0.75" fill="#8deafa" opacity="0.7" />
                        <rect x="13.5" y="15" width="11" height="2.2" rx="1.1" fill="#087e8b" opacity="0.8" />
                        <rect x="13.5" y="20" width="8" height="2.2" rx="1.1" fill="#087e8b" opacity="0.45" />
                        <circle cx="28" cy="28" r="6.5" fill="url(#sp-3d-rec-badge)" stroke="#ffffff" strokeWidth="1.5" />
                        <path d="m25.3 28 1.8 1.8 3.6-3.6" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <span
                      className="sp-feature-pill"
                      style={{
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 700,
                        color: 'var(--color-roles-primary)',
                        backgroundColor: 'rgba(8, 126, 139, 0.06)',
                      }}
                    >
                      My Child&apos;s Records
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
                      Private Student Records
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
                      Direct access to staff-recorded daily attendance, active enrollment status, and verified outstanding fee records for each linked student.
                    </p>
                  </div>
                </article>

                {/* Confirm Arrival */}
                <article
                  className="sp-card sp-feature-card"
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
                      className="sp-feature-icon"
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
                      <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
                        <defs>
                          <linearGradient id="sp-3d-qr-tile" x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#14b8a6" />
                            <stop offset="100%" stopColor="#0f766e" />
                          </linearGradient>
                        </defs>
                        <rect x="7" y="8" width="26" height="26" rx="7" fill="#004f57" opacity="0.22" transform="translate(0, 2)" />
                        <rect x="7" y="6" width="26" height="26" rx="7" fill="url(#sp-3d-qr-tile)" />
                        <rect x="8.5" y="7" width="23" height="2" rx="1" fill="#ffffff" opacity="0.35" />
                        <rect x="11.5" y="10.5" width="7" height="7" rx="1.8" fill="#ffffff" />
                        <rect x="21.5" y="10.5" width="7" height="7" rx="1.8" fill="#ffffff" />
                        <rect x="11.5" y="20.5" width="7" height="7" rx="1.8" fill="#ffffff" />
                        <rect x="13.7" y="12.7" width="2.6" height="2.6" rx="0.6" fill="#0f766e" />
                        <rect x="23.7" y="12.7" width="2.6" height="2.6" rx="0.6" fill="#0f766e" />
                        <rect x="13.7" y="22.7" width="2.6" height="2.6" rx="0.6" fill="#0f766e" />
                        <circle cx="27.5" cy="27.5" r="6" fill="#22c55e" stroke="#ffffff" strokeWidth="1.5" />
                        <path d="m25 27.5 1.7 1.7 3.3-3.3" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <span
                      className="sp-feature-pill"
                      style={{
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 700,
                        color: 'var(--color-roles-primary)',
                        backgroundColor: 'rgba(8, 126, 139, 0.06)',
                      }}
                    >
                      Confirm Arrival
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
                      Morning Gate Check-in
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
                      Confirm your child&apos;s daily morning arrival at the gate using the school&apos;s active daily QR code or a 6-digit manual fallback code.
                    </p>
                  </div>
                </article>

                {/* Pay Fees */}
                <article
                  className="sp-card sp-feature-card"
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
                      className="sp-feature-icon"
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
                      <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
                        <defs>
                          <linearGradient id="sp-3d-pay-back" x1="6" y1="8" x2="34" y2="28" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#066a75" />
                            <stop offset="100%" stopColor="#004f57" />
                          </linearGradient>
                          <linearGradient id="sp-3d-pay-front" x1="5" y1="12" x2="35" y2="33" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#2dd4bf" />
                            <stop offset="100%" stopColor="#087e8b" />
                          </linearGradient>
                        </defs>
                        <rect x="8" y="8" width="26" height="18" rx="4" fill="url(#sp-3d-pay-back)" opacity="0.45" />
                        <rect x="5" y="13" width="28" height="19" rx="4.5" fill="url(#sp-3d-pay-front)" />
                        <rect x="5" y="17.5" width="28" height="4" fill="#002a2f" opacity="0.35" />
                        <rect x="9" y="24" width="6.5" height="4.5" rx="1.2" fill="#fde047" />
                        <rect x="19" y="25.5" width="9" height="2" rx="1" fill="#ffffff" opacity="0.85" />
                      </svg>
                    </span>
                    <span
                      className="sp-feature-pill"
                      style={{
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 700,
                        color: 'var(--color-roles-primary)',
                        backgroundColor: 'rgba(8, 126, 139, 0.06)',
                      }}
                    >
                      Pay Fees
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
                      Straightforward Fee Payment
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
                      Review outstanding balances computed in Nigerian Naira (NGN) and complete payments securely through Flutterwave with server-side verification.
                    </p>
                  </div>
                </article>

                {/* Ask the Office */}
                <article
                  className="sp-card sp-feature-card"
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
                      className="sp-feature-icon"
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
                      <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
                        <defs>
                          <linearGradient id="sp-3d-support" x1="8" y1="8" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#34d399" />
                            <stop offset="100%" stopColor="#087e8b" />
                          </linearGradient>
                        </defs>
                        <path d="M9 21v-2a11 11 0 0 1 22 0v2" stroke="#004f57" strokeWidth="3.2" strokeLinecap="round" />
                        <rect x="6" y="18" width="6.5" height="11" rx="3.2" fill="url(#sp-3d-support)" />
                        <rect x="27.5" y="18" width="6.5" height="11" rx="3.2" fill="url(#sp-3d-support)" />
                        <path d="M30.5 27.5v1.5a4.5 4.5 0 0 1-4.5 4.5h-4.5" stroke="#087e8b" strokeWidth="2.5" strokeLinecap="round" />
                        <rect x="17" y="31.5" width="6" height="3.5" rx="1.75" fill="#004f57" />
                      </svg>
                    </span>
                    <span
                      className="sp-feature-pill"
                      style={{
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 700,
                        color: 'var(--color-roles-primary)',
                        backgroundColor: 'rgba(8, 126, 139, 0.06)',
                      }}
                    >
                      Ask the Office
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
                      Front Desk Human Support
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
                      When questions require human review or decisions, route directly to the designated school Front Desk Officer on WhatsApp with prefilled inquiries.
                    </p>
                  </div>
                </article>

                {/* Privacy & Security Foundation */}
                <article
                  className="sp-card sp-feature-card"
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
                      className="sp-feature-icon"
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
                      <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
                        <defs>
                          <linearGradient id="sp-3d-lock-body" x1="8" y1="16" x2="32" y2="35" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#2dd4bf" />
                            <stop offset="100%" stopColor="#087e8b" />
                          </linearGradient>
                        </defs>
                        <path d="M14 17v-4a6 6 0 0 1 12 0v4" stroke="#004f57" strokeWidth="3.4" strokeLinecap="round" />
                        <rect x="8.5" y="17.5" width="23" height="17.5" rx="4.5" fill="#004f57" opacity="0.22" transform="translate(0, 1.5)" />
                        <rect x="8.5" y="16" width="23" height="17.5" rx="4.5" fill="url(#sp-3d-lock-body)" />
                        <rect x="10.5" y="17.5" width="19" height="2" rx="1" fill="#ffffff" opacity="0.35" />
                        <circle cx="20" cy="23.5" r="2.2" fill="#ffffff" />
                        <rect x="19" y="24.5" width="2" height="4.5" rx="1" fill="#ffffff" />
                      </svg>
                    </span>
                    <span
                      className="sp-feature-pill"
                      style={{
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 700,
                        color: 'var(--color-roles-primary)',
                        backgroundColor: 'rgba(8, 126, 139, 0.06)',
                      }}
                    >
                      Built-in Protection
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
                      Privacy by Design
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
                      Public school information and private child records are strictly segregated. Student data is never exposed to AI models and is protected by server-side guardian authorization.
                    </p>
                  </div>
                </article>
              </div>
            </section>

            {/* ONBOARDING & ACCESS STEPS SECTION */}
            <section
              aria-labelledby="onboarding-heading"
              style={{
                width: '100%',
                padding: '56px 0',
                boxSizing: 'border-box',
              }}
            >
              <div
                className="sp-access-container"
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  width: '100%',
                  boxSizing: 'border-box',
                  backgroundColor: 'var(--color-roles-surface)',
                  backgroundImage:
                    'linear-gradient(to right, rgba(8, 126, 139, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(8, 126, 139, 0.045) 1px, transparent 1px), linear-gradient(105deg, rgba(8, 126, 139, 0.05) 0%, rgba(8, 126, 139, 0.08) 55%, rgba(8, 126, 139, 0.14) 100%)',
                  backgroundSize: '44px 44px, 44px 44px, 100% 100%',
                  border: '1px solid rgba(8, 126, 139, 0.14)',
                  boxShadow: '0 12px 32px rgba(8, 126, 139, 0.06)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '22px',
                }}
              >
                {/* Diagonal layered ribbon accents sweeping from top-right */}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: '-120px',
                    right: '175px',
                    width: '130px',
                    height: '580px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(8, 126, 139, 0.11)',
                    transform: 'rotate(42deg)',
                    pointerEvents: 'none',
                    zIndex: 0,
                  }}
                />
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: '20px',
                    right: '-30px',
                    width: '210px',
                    height: '580px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(8, 126, 139, 0.16)',
                    transform: 'rotate(42deg)',
                    pointerEvents: 'none',
                    zIndex: 0,
                  }}
                />

                {/* Section Header */}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    gap: '10px',
                    maxWidth: '920px',
                    margin: '0 auto',
                  }}
                >
                  <h2
                    id="onboarding-heading"
                    style={{
                      fontFamily: 'var(--typography-headline-small-fontfamily)',
                      fontSize: 'var(--typography-headline-small-fontsize)',
                      fontWeight: 'var(--typography-headline-small-fontweight)',
                      color: 'var(--primitives-color-palettes-primary-primary10)',
                      margin: 0,
                      lineHeight: 1.2,
                    }}
                  >
                    How Parent Access Works
                  </h2>

                  <p
                    style={{
                      fontFamily: 'var(--typography-body-medium-fontfamily)',
                      fontSize: 'var(--typography-body-medium-fontsize)',
                      lineHeight: 'var(--typography-body-medium-lineheight)',
                      color: 'var(--color-roles-on-surface)',
                      margin: 0,
                    }}
                  >
                    Simple registration with secure email verification and school-approved access to your child&apos;s records.
                  </p>
                </div>

                {/* Three Equal-Width White Step Cards */}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                    gap: '14px',
                  }}
                >
                  {/* Step 1 */}
                  <div
                    className="sp-card sp-feature-card"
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
                        className="sp-feature-icon"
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
                        <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
                          <defs>
                            <linearGradient id="sp-3d-step1" x1="5" y1="8" x2="35" y2="32" gradientUnits="userSpaceOnUse">
                              <stop offset="0%" stopColor="#2dd4bf" />
                              <stop offset="100%" stopColor="#087e8b" />
                            </linearGradient>
                          </defs>
                          <rect x="6" y="10" width="28" height="22" rx="5" fill="#004f57" opacity="0.22" transform="translate(0, 2)" />
                          <rect x="5" y="9" width="28" height="22" rx="5" fill="url(#sp-3d-step1)" />
                          <rect x="7" y="10" width="24" height="2" rx="1" fill="#ffffff" opacity="0.35" />
                          <circle cx="13.5" cy="17.5" r="3" fill="#ffffff" />
                          <path d="M9.5 26c.7-2.2 2.2-3.2 4-3.2s3.3 1 4 3.2" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
                          <rect x="21" y="15.5" width="8" height="2.2" rx="1.1" fill="#ffffff" />
                          <rect x="21" y="20.5" width="6" height="2.2" rx="1.1" fill="#ffffff" opacity="0.85" />
                        </svg>
                      </span>
                      <span
                        className="sp-feature-pill"
                        style={{
                          padding: '3px 10px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          color: 'var(--color-roles-primary)',
                          backgroundColor: 'rgba(8, 126, 139, 0.06)',
                        }}
                      >
                        Step 01
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div
                        style={{
                          fontFamily: 'var(--typography-title-medium-fontfamily)',
                          fontSize: '16.5px',
                          fontWeight: 700,
                          color: 'var(--color-roles-on-surface)',
                        }}
                      >
                        1. Register
                      </div>
                      <p
                        style={{
                          fontFamily: 'var(--typography-body-medium-fontfamily)',
                          fontSize: '13.5px',
                          lineHeight: 1.55,
                          color: 'var(--color-roles-on-surface-variant)',
                          margin: 0,
                        }}
                      >
                        Create your parent account using your name, email address, and password. Provide your child&apos;s official Student Number to identify the correct student.
                      </p>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div
                    className="sp-card sp-feature-card"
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
                        className="sp-feature-icon"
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
                        <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
                          <defs>
                            <linearGradient id="sp-3d-step2" x1="5" y1="9" x2="33" y2="31" gradientUnits="userSpaceOnUse">
                              <stop offset="0%" stopColor="#38bdf8" />
                              <stop offset="100%" stopColor="#087e8b" />
                            </linearGradient>
                          </defs>
                          <rect x="6" y="10" width="26" height="20" rx="4.5" fill="#004f57" opacity="0.22" transform="translate(0, 2)" />
                          <rect x="5" y="9" width="26" height="20" rx="4.5" fill="url(#sp-3d-step2)" />
                          <path d="M6.5 11.5 18 19.5l11.5-8" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                          <circle cx="29" cy="26" r="6" fill="#22c55e" stroke="#ffffff" strokeWidth="1.5" />
                          <path d="m26.5 26 1.7 1.7 3.3-3.3" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                      <span
                        className="sp-feature-pill"
                        style={{
                          padding: '3px 10px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          color: 'var(--color-roles-primary)',
                          backgroundColor: 'rgba(8, 126, 139, 0.06)',
                        }}
                      >
                        Step 02
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div
                        style={{
                          fontFamily: 'var(--typography-title-medium-fontfamily)',
                          fontSize: '16.5px',
                          fontWeight: 700,
                          color: 'var(--color-roles-on-surface)',
                        }}
                      >
                        2. Verify Email
                      </div>
                      <p
                        style={{
                          fontFamily: 'var(--typography-body-medium-fontfamily)',
                          fontSize: '13.5px',
                          lineHeight: 1.55,
                          color: 'var(--color-roles-on-surface-variant)',
                          margin: 0,
                        }}
                      >
                        Confirm your email address using the secure, single-use verification link sent to your inbox.
                      </p>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div
                    className="sp-card sp-feature-card"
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
                        className="sp-feature-icon"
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
                        <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
                          <defs>
                            <linearGradient id="sp-3d-step3" x1="8" y1="6" x2="32" y2="35" gradientUnits="userSpaceOnUse">
                              <stop offset="0%" stopColor="#34d399" />
                              <stop offset="100%" stopColor="#087e8b" />
                            </linearGradient>
                          </defs>
                          <path d="M20 7.5 8.5 12v9c0 7.6 4.9 13.6 11.5 15.5 6.6-1.9 11.5-7.9 11.5-15.5v-9L20 7.5z" fill="#004f57" opacity="0.22" transform="translate(0, 2)" />
                          <path d="M20 5.5 8.5 10v9c0 7.6 4.9 13.6 11.5 15.5 6.6-1.9 11.5-7.9 11.5-15.5v-9L20 5.5z" fill="url(#sp-3d-step3)" />
                          <path d="M14.5 19.5 18.2 23.2 26 15.5" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                      <span
                        className="sp-feature-pill"
                        style={{
                          padding: '3px 10px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          color: 'var(--color-roles-primary)',
                          backgroundColor: 'rgba(8, 126, 139, 0.06)',
                        }}
                      >
                        Step 03
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div
                        style={{
                          fontFamily: 'var(--typography-title-medium-fontfamily)',
                          fontSize: '16.5px',
                          fontWeight: 700,
                          color: 'var(--color-roles-on-surface)',
                        }}
                      >
                        3. School Approval
                      </div>
                      <p
                        style={{
                          fontFamily: 'var(--typography-body-medium-fontfamily)',
                          fontSize: '13.5px',
                          lineHeight: 1.55,
                          color: 'var(--color-roles-on-surface-variant)',
                          margin: 0,
                        }}
                      >
                        The school verifies your request and confirms your relationship with the student before granting access to your child&apos;s records.
                      </p>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    marginTop: '4px',
                    display: 'flex',
                    justifyContent: 'center',
                  }}
                >
                  <Link
                    href="/auth?view=register"
                    className="sp-cta-interactive"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '10px',
                      backgroundColor: 'var(--color-roles-primary)',
                      color: 'var(--color-roles-on-primary)',
                      fontFamily: 'var(--typography-label-large-fontfamily)',
                      fontSize: 'var(--typography-label-large-fontsize)',
                      fontWeight: 600,
                      padding: '10px 10px 10px 22px',
                      boxShadow: '0 6px 16px rgba(8, 126, 139, 0.18)',
                      textDecoration: 'none',
                      borderRadius: '999px',
                    }}
                  >
                    <span>Get Started</span>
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
                </div>
              </div>
            </section>

            {/* FREQUENTLY ASKED QUESTIONS SECTION */}
            <section
              aria-labelledby="faq-heading"
              style={{
                width: '100%',
                padding: '56px 0',
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '32px',
                  width: '100%',
                  maxWidth: '760px',
                  margin: '0 auto',
                }}
              >
                <div style={{ textAlign: 'center' }}>
                  <h2
                    id="faq-heading"
                    style={{
                      fontFamily: 'var(--typography-headline-small-fontfamily)',
                      fontSize: 'var(--typography-headline-small-fontsize)',
                      fontWeight: 'var(--typography-headline-small-fontweight)',
                      color: 'var(--color-roles-on-surface)',
                      margin: 0,
                    }}
                  >
                    Frequently Asked Questions
                  </h2>
                  <p
                    style={{
                      fontFamily: 'var(--typography-body-medium-fontfamily)',
                      fontSize: 'var(--typography-body-medium-fontsize)',
                      color: 'var(--color-roles-on-surface-variant)',
                      marginTop: '6px',
                    }}
                  >
                    Find answers to common questions about registering and using SchoolPass.
                  </p>
                </div>

                <LandingFaqAccordion />
              </div>
            </section>
          </>
        )}
      </main>

      {/* ========================================================
          3. FOOTER (Full-Bleed Band with Aligned Inner Container)
          ======================================================== */}
      <footer
        style={{
          width: '100vw',
          marginLeft: 'calc(50% - 50vw)',
          backgroundColor: 'rgba(8, 126, 139, 0.035)',
          borderTop: '1px solid rgba(8, 126, 139, 0.06)',
          padding: '44px 0 30px 0',
          boxSizing: 'border-box',
          marginTop: '16px',
        }}
      >
        <div
          style={{
            maxWidth: '1040px',
            margin: '0 auto',
            padding: '0 20px',
            width: '100%',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            gap: '28px',
          }}
        >
          {/* Top Row: Brand & Link Groups */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: '32px',
              width: '100%',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '340px' }}>
              <Link
                href="/"
                className="sp-text-link"
                style={{
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  alignSelf: 'flex-start',
                }}
                aria-label="SchoolPass home"
              >
                <span
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--color-roles-primary)',
                    color: 'var(--color-roles-on-primary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                    <path d="M6 12v5c3 3 9 3 12 0v-5" />
                  </svg>
                </span>
                <span
                  style={{
                    fontFamily: 'var(--typography-title-medium-fontfamily)',
                    fontSize: '18px',
                    fontWeight: 700,
                    color: 'var(--color-roles-primary)',
                    letterSpacing: '-0.01em',
                  }}
                >
                  SchoolPass
                </span>
              </Link>
              <p
                style={{
                  fontFamily: 'var(--typography-body-small-fontfamily)',
                  fontSize: '13.5px',
                  lineHeight: 1.5,
                  color: 'var(--color-roles-on-surface-variant)',
                  margin: 0,
                }}
              >
                The school&apos;s answers. Your child&apos;s records. One place.
              </p>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '44px',
              }}
            >
              {/* Portal Links */}
              <nav
                aria-label="Footer portal navigation"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: 'var(--color-roles-on-surface)',
                  }}
                >
                  Portal
                </span>
                <Link
                  href="/auth?view=login"
                  className="sp-text-link"
                  style={{
                    fontSize: '13.5px',
                    fontWeight: 500,
                    color: 'var(--color-roles-on-surface-variant)',
                    textDecoration: 'none',
                  }}
                >
                  Sign In
                </Link>
                <Link
                  href="/auth?view=register"
                  className="sp-text-link"
                  style={{
                    fontSize: '13.5px',
                    fontWeight: 500,
                    color: 'var(--color-roles-on-surface-variant)',
                    textDecoration: 'none',
                  }}
                >
                  Register
                </Link>
              </nav>

              {/* Legal Links */}
              <nav
                aria-label="Footer legal and policy navigation"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: 'var(--color-roles-on-surface)',
                  }}
                >
                  Legal
                </span>
                <Link
                  href="/?view=privacy"
                  className="sp-text-link"
                  style={{
                    fontSize: '13.5px',
                    color:
                      currentView === 'privacy'
                        ? 'var(--color-roles-primary)'
                        : 'var(--color-roles-on-surface-variant)',
                    textDecoration: 'none',
                    fontWeight: currentView === 'privacy' ? 700 : 500,
                  }}
                >
                  Privacy Policy
                </Link>
                <Link
                  href="/?view=terms"
                  className="sp-text-link"
                  style={{
                    fontSize: '13.5px',
                    color:
                      currentView === 'terms'
                        ? 'var(--color-roles-primary)'
                        : 'var(--color-roles-on-surface-variant)',
                    textDecoration: 'none',
                    fontWeight: currentView === 'terms' ? 700 : 500,
                  }}
                >
                  Terms of Service
                </Link>
              </nav>
            </div>
          </div>

          {/* Bottom Bar */}
          <div
            style={{
              borderTop: '1px solid rgba(8, 126, 139, 0.06)',
              paddingTop: '20px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              fontSize: '12.5px',
              color: 'var(--color-roles-on-surface-variant)',
            }}
          >
            <span>&copy; {new Date().getFullYear()} SchoolPass. All rights reserved.</span>
            <span>Private school parent portal &middot; NDPA 2023 compliant</span>
          </div>
        </div>
      </footer>

      {/* Floating Help Button & Support Modal */}
      <LandingHelpModal
        whatsappNumber={
          (await getOperationalSettings().catch(() => null))?.frontDeskWhatsapp ||
          process.env.NEXT_PUBLIC_FRONT_DESK_WHATSAPP ||
          process.env.FRONT_DESK_WHATSAPP
        }
        schoolEmail={process.env.NEXT_PUBLIC_SCHOOL_EMAIL || process.env.SCHOOL_EMAIL}
      />
    </div>
  );
}
