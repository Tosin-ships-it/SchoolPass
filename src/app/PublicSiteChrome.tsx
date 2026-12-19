import React from 'react';
import Link from 'next/link';

export interface PublicSessionSummary {
  role: string;
  user: {
    name: string;
  };
}

interface PublicHeaderProps {
  session?: PublicSessionSummary | null;
  activePath?: '/' | '/about' | '/for-schools';
  showSectionLinks?: boolean;
}

interface PublicFooterProps {
  currentView?: string;
}

export function PublicSiteStyles() {
  return (
    <style>{`
      .sp-btn-primary {
        transition: background-color 0.2s cubic-bezier(0.16, 1, 0.3, 1),
          transform 0.15s cubic-bezier(0.16, 1, 0.3, 1),
          box-shadow 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .sp-btn-primary:hover {
        background-color: var(--primitives-color-palettes-primary-primary30) !important;
        box-shadow: 0 6px 14px rgba(8, 126, 139, 0.25) !important;
        transform: translateY(-1px);
      }
      .sp-btn-primary:active {
        transform: translateY(0) scale(0.985);
      }

      .sp-btn-secondary {
        transition: background-color 0.2s ease,
          border-color 0.2s ease,
          color 0.2s ease,
          transform 0.15s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .sp-btn-secondary:hover {
        background-color: rgba(8, 126, 139, 0.08) !important;
        border-color: var(--color-roles-primary) !important;
        color: var(--color-roles-primary) !important;
        transform: translateY(-1px);
      }
      .sp-btn-secondary:active {
        transform: translateY(0) scale(0.985);
      }

      .sp-cta-interactive {
        position: relative;
        transition: background-color 0.22s cubic-bezier(0.16, 1, 0.3, 1),
          transform 0.18s cubic-bezier(0.16, 1, 0.3, 1),
          box-shadow 0.22s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .sp-cta-interactive:hover {
        background-color: var(--primitives-color-palettes-primary-primary30) !important;
        box-shadow: 0 10px 24px rgba(8, 126, 139, 0.28) !important;
        transform: translateY(-2px);
      }
      .sp-cta-interactive:active {
        transform: translateY(0) scale(0.985);
      }
      .sp-cta-arrow {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        border-radius: 999px;
        background-color: rgba(255, 255, 255, 0.2);
        transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1),
          background-color 0.22s ease;
      }
      .sp-cta-interactive:hover .sp-cta-arrow {
        transform: translateX(3px);
        background-color: rgba(255, 255, 255, 0.3);
      }

      .sp-text-link {
        transition: color 0.15s ease, opacity 0.15s ease;
      }
      .sp-text-link:hover {
        color: var(--color-roles-primary) !important;
      }

      .sp-nav-link {
        padding: 7px 13px;
        border-radius: 999px;
        font-size: 14px;
        font-weight: 500;
        color: var(--color-roles-on-surface-variant);
        text-decoration: none;
        transition: background-color 0.18s ease, color 0.18s ease;
        white-space: nowrap;
      }
      .sp-nav-link:hover {
        background-color: rgba(8, 126, 139, 0.08);
        color: var(--color-roles-primary);
      }
      .sp-nav-link[aria-current="page"] {
        background-color: rgba(8, 126, 139, 0.1);
        color: var(--color-roles-primary);
        font-weight: 600;
      }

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
        padding: 32px 24px;
        gap: 24px;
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

      @media (max-width: 860px) {
        .sp-center-nav {
          display: none !important;
        }
      }
      @media (max-width: 768px) {
        .sp-desktop-nav {
          display: none !important;
        }
        .sp-mobile-nav {
          display: block !important;
        }
      }
    `}</style>
  );
}

function BrandMark({ size = 32, iconSize = 17 }: { size?: number; iconSize?: number }) {
  return (
    <span
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: size >= 32 ? '9px' : '8px',
        backgroundColor: 'var(--color-roles-primary)',
        color: 'var(--color-roles-on-primary)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: size >= 32 ? '0 3px 10px rgba(8, 126, 139, 0.2)' : 'none',
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      <svg
        width={iconSize}
        height={iconSize}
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
  );
}

export function PublicHeader({
  session = null,
  activePath = '/',
  showSectionLinks = true,
}: PublicHeaderProps) {
  return (
    <header
      style={{
        width: '100vw',
        marginLeft: 'calc(50% - 50vw)',
        backgroundColor: 'rgba(240, 249, 250, 0.9)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(8, 126, 139, 0.1)',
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
            <BrandMark />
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

        {/* Center Navigation Links (Desktop) */}
        <nav
          aria-label="Primary navigation"
          className="sp-center-nav"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          {showSectionLinks ? (
            <>
              <a href="#features-heading" className="sp-nav-link">
                Features
              </a>
              <a href="#onboarding-heading" className="sp-nav-link">
                How It Works
              </a>
              <a href="#faq-heading" className="sp-nav-link">
                FAQ
              </a>
            </>
          ) : (
            <Link
              href="/"
              className="sp-nav-link"
              aria-current={activePath === '/' ? 'page' : undefined}
            >
              Home
            </Link>
          )}
          <Link
            href="/for-schools"
            className="sp-nav-link"
            aria-current={activePath === '/for-schools' ? 'page' : undefined}
          >
            For Schools
          </Link>
          <Link
            href="/about"
            className="sp-nav-link"
            aria-current={activePath === '/about' ? 'page' : undefined}
          >
            About
          </Link>
        </nav>

        {/* Desktop Auth Actions */}
        <nav aria-label="Account navigation" className="sp-desktop-nav">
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

        {/* Mobile Hamburger & Full-Screen Slider */}
        <div className="sp-mobile-nav">
          <input
            type="checkbox"
            id="sp-mobile-slider-toggle"
            aria-hidden="true"
            tabIndex={-1}
            style={{ display: 'none' }}
          />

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
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </label>

          <div
            id="sp-mobile-slider-drawer"
            className="sp-mobile-slider"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
          >
            <div className="sp-slider-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <BrandMark />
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
              </div>

              <label
                htmlFor="sp-mobile-slider-toggle"
                className="sp-close-btn"
                role="button"
                tabIndex={0}
                aria-label="Close navigation menu"
              >
                <svg
                  aria-hidden="true"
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

            <div className="sp-slider-content">
              <div style={{ maxWidth: '320px', width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <span
                  style={{
                    fontFamily: 'var(--typography-label-medium-fontfamily)',
                    fontSize: 'var(--typography-label-medium-fontsize)',
                    fontWeight: 700,
                    color: 'var(--color-roles-primary)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.01em',
                  }}
                >
                  SchoolPass Portal
                </span>
                <p
                  style={{
                    fontFamily: 'var(--typography-headline-small-fontfamily)',
                    fontSize: 'var(--typography-headline-small-fontsize)',
                    fontWeight: 600,
                    letterSpacing: '-0.02em',
                    color: 'var(--color-roles-on-surface)',
                    lineHeight: 1.3,
                    margin: 0,
                  }}
                >
                  The school&apos;s answers. Your child&apos;s records. One place.
                </p>
              </div>

              <nav
                aria-label="Mobile page links"
                style={{
                  width: '100%',
                  maxWidth: '320px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <Link
                  href="/"
                  className="sp-nav-link"
                  aria-current={activePath === '/' ? 'page' : undefined}
                  style={{ padding: '10px 16px', fontSize: '15px' }}
                >
                  Home
                </Link>
                <Link
                  href="/for-schools"
                  className="sp-nav-link"
                  aria-current={activePath === '/for-schools' ? 'page' : undefined}
                  style={{ padding: '10px 16px', fontSize: '15px' }}
                >
                  For Schools
                </Link>
                <Link
                  href="/about"
                  className="sp-nav-link"
                  aria-current={activePath === '/about' ? 'page' : undefined}
                  style={{ padding: '10px 16px', fontSize: '15px' }}
                >
                  About
                </Link>
              </nav>

              <div style={{ width: '100%', maxWidth: '320px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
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
                  </>
                )}
              </div>
            </div>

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
        </div>
      </div>
    </header>
  );
}

export function PublicFooter({ currentView }: PublicFooterProps) {
  return (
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
              <BrandMark size={30} iconSize={16} />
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
            {/* Company Links */}
            <nav
              aria-label="Footer company navigation"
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
                Company
              </span>
              <Link
                href="/about"
                className="sp-text-link"
                style={{
                  fontSize: '13.5px',
                  fontWeight: 500,
                  color: 'var(--color-roles-on-surface-variant)',
                  textDecoration: 'none',
                }}
              >
                About Us
              </Link>
              <Link
                href="/for-schools"
                className="sp-text-link"
                style={{
                  fontSize: '13.5px',
                  fontWeight: 500,
                  color: 'var(--color-roles-on-surface-variant)',
                  textDecoration: 'none',
                }}
              >
                For Schools
              </Link>
            </nav>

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

        <div
          style={{
            borderTop: '1px solid rgba(8, 126, 139, 0.06)',
            paddingTop: '20px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--typography-body-small-fontfamily)',
              fontSize: '12.5px',
              color: 'var(--color-roles-on-surface-variant)',
            }}
          >
            &copy; {new Date().getFullYear()} SchoolPass. All rights reserved.
          </span>
          <span
            style={{
              fontFamily: 'var(--typography-body-small-fontfamily)',
              fontSize: '12.5px',
              color: 'var(--color-roles-on-surface-variant)',
            }}
          >
            Private school management, made simple for parents.
          </span>
        </div>
      </div>
    </footer>
  );
}
