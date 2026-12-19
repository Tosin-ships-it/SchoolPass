'use client';

import React, { useState } from 'react';

type PillarKey = 'operations' | 'privacy';

interface PillarPoint {
  badge: string;
  title: string;
  detail: string;
}

const PILLARS: Record<
  PillarKey,
  {
    label: string;
    heading: string;
    subtitle: string;
    points: PillarPoint[];
  }
> = {
  operations: {
    label: 'Operational Benefits',
    heading: 'Operational Benefits',
    subtitle: 'Organised school information, verified intake, and clear daily staff workflows.',
    points: [
      {
        badge: '01',
        title: 'Organised School Information',
        detail:
          'Keep policies, fee schedules, and term dates in one managed place, and review any reported AI answers from the staff portal.',
      },
      {
        badge: '02',
        title: 'Verified Guardian Onboarding',
        detail:
          'Generate unique Student Numbers at intake and track parent link requests cleanly until staff review and approve them.',
      },
      {
        badge: '03',
        title: 'Clear Daily Staff Workflows',
        detail:
          'Display daily gate codes, record attendance, verify fee payments, and route unanswered questions to one Front Desk WhatsApp contact.',
      },
    ],
  },
  privacy: {
    label: 'Privacy & Control',
    heading: 'Privacy & Control',
    subtitle: 'Strict data separation, staff-approved links, and server-side checks.',
    points: [
      {
        badge: '01',
        title: 'School-Controlled Knowledge',
        detail:
          'Ask the School reads only approved school-wide information and never accesses student, attendance, arrival, or fee tables.',
      },
      {
        badge: '02',
        title: 'Staff-Approved Guardian Links',
        detail:
          'Parents cannot link themselves to a student. Authorised staff approve or remove every guardian relationship.',
      },
      {
        badge: '03',
        title: 'Role-Based Access & Server Checks',
        detail:
          'Parent, Staff, Front Desk, and Admin permissions are separated, and every private record request is verified on the server.',
      },
    ],
  },
};

export function SchoolPillarsSection() {
  const [activePillar, setActivePillar] = useState<PillarKey>('operations');
  const [hasInteracted, setHasInteracted] = useState(false);
  const current = PILLARS[activePillar];

  return (
    <section
      aria-labelledby="operations-privacy-heading"
      style={{
        width: '100%',
        padding: '24px 0 48px 0',
        boxSizing: 'border-box',
      }}
    >
      <style>{`
        @keyframes sp-hand-nudge {
          0%, 100% {
            transform: translateY(0px) rotate(-8deg);
          }
          50% {
            transform: translateY(-5px) rotate(-2deg);
          }
        }
        .sp-hand-prompt {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          animation: sp-hand-nudge 1.3s ease-in-out infinite;
          pointer-events: none;
        }
        @media (prefers-reduced-motion: reduce) {
          .sp-hand-prompt {
            animation: none;
          }
        }
      `}</style>
      <div
        style={{
          backgroundColor:
            activePillar === 'privacy' ? 'rgba(8, 126, 139, 0.04)' : 'var(--color-roles-surface)',
          border: '1px solid rgba(8, 126, 139, 0.09)',
          borderRadius: '18px',
          padding: '28px 32px',
          boxShadow: '0 4px 16px rgba(0, 42, 47, 0.04)',
          display: 'flex',
          flexDirection: 'column',
          gap: '26px',
          transition: 'background-color 0.2s ease',
        }}
      >
        {/* Header + Single Segmented Toggle */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '16px 24px',
          }}
        >
          <div style={{ maxWidth: '520px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <h2
              id="operations-privacy-heading"
              style={{
                fontFamily: 'var(--typography-headline-small-fontfamily)',
                fontSize: 'var(--typography-headline-small-fontsize)',
                fontWeight: 600,
                letterSpacing: '-0.02em',
                color: 'var(--color-roles-on-surface)',
                margin: 0,
              }}
            >
              {current.heading}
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
              {current.subtitle}
            </p>
          </div>

          <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
            <div
              role="tablist"
              aria-label="Operational benefits and privacy controls"
              style={{
                display: 'inline-flex',
                padding: '4px',
                borderRadius: '999px',
                backgroundColor: 'rgba(8, 126, 139, 0.07)',
                border: '1px solid rgba(8, 126, 139, 0.09)',
                gap: '4px',
              }}
            >
              {(['operations', 'privacy'] as const).map((key) => {
                const isSelected = activePillar === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    id={`pillar-tab-${key}`}
                    aria-selected={isSelected}
                    aria-controls="pillar-tabpanel"
                    onClick={() => {
                      setActivePillar(key);
                      setHasInteracted(true);
                    }}
                    style={{
                      border: 'none',
                      cursor: 'pointer',
                      padding: '8px 18px',
                      borderRadius: '999px',
                      fontFamily: 'var(--typography-label-large-fontfamily)',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      backgroundColor: isSelected ? 'var(--color-roles-primary)' : 'transparent',
                      color: isSelected
                        ? 'var(--color-roles-on-primary)'
                        : 'var(--color-roles-on-surface-variant)',
                      boxShadow: isSelected ? '0 3px 10px rgba(8, 126, 139, 0.2)' : 'none',
                      transition: 'background-color 0.18s ease, color 0.18s ease',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {PILLARS[key].label}
                  </button>
                );
              })}
            </div>

            {!hasInteracted && (
              <span
                aria-hidden="true"
                className="sp-hand-prompt"
                style={{
                  position: 'absolute',
                  right: '16px',
                  bottom: '-24px',
                  fontSize: '20px',
                  lineHeight: 1,
                  filter: 'drop-shadow(0 2px 4px rgba(0, 42, 47, 0.18))',
                }}
              >
                👆
              </span>
            )}
          </div>
        </div>

        {/* All 3 Points Immediately Visible */}
        <div
          role="tabpanel"
          id="pillar-tabpanel"
          aria-labelledby={`pillar-tab-${activePillar}`}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '20px 28px',
          }}
        >
          {current.points.map((point) => (
            <div
              key={point.title}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                paddingTop: '14px',
                borderTop: '1px solid rgba(8, 126, 139, 0.08)',
              }}
            >
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: 'var(--color-roles-primary)',
                  letterSpacing: '0.04em',
                }}
              >
                {point.badge}
              </span>
              <h3
                style={{
                  fontFamily: 'var(--typography-title-medium-fontfamily)',
                  fontSize: '16px',
                  fontWeight: 700,
                  color: 'var(--color-roles-on-surface)',
                  margin: 0,
                }}
              >
                {point.title}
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
                {point.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
