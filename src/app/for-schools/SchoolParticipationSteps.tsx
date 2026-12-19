import React from 'react';

const PARTICIPATION_STEPS = [
  {
    step: '01',
    tag: 'Setup',
    title: 'Configure School Settings',
    detail:
      'School administrators set the active academic session, current term dates, non-school days, and the single Front Desk Officer WhatsApp number.',
  },
  {
    step: '02',
    tag: 'Team & Info',
    title: 'Add Authorised Staff & Approved Info',
    detail:
      'Assign Staff, Front Desk, and Admin permissions, then publish the school’s approved information so parent questions are answered accurately.',
  },
  {
    step: '03',
    tag: 'Families',
    title: 'Issue Student Numbers & Approve Guardians',
    detail:
      'Provide official Student Numbers to families and review guardian link requests in the Staff & Admin interface before private records are shared.',
  },
];

export function SchoolParticipationSteps() {
  return (
    <section
      aria-labelledby="school-participation-steps-heading"
      style={{
        width: '100%',
        padding: '28px 0 48px 0',
        boxSizing: 'border-box',
      }}
    >
      <style>{`
        .sp-step-card {
          background-color: var(--color-roles-surface);
          border: 1px solid rgba(8, 126, 139, 0.14);
          box-shadow: 0 4px 16px rgba(0, 42, 47, 0.04);
          transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1),
            border-color 0.2s ease,
            box-shadow 0.24s cubic-bezier(0.16, 1, 0.3, 1),
            background-color 0.2s ease;
        }
        .sp-step-card:hover {
          transform: translateY(-4px);
          background-color: rgba(8, 126, 139, 0.035);
          border-color: var(--color-roles-primary);
          box-shadow: 0 10px 24px rgba(8, 126, 139, 0.1);
        }
        .sp-step-badge {
          background: rgba(8, 126, 139, 0.1);
          color: var(--color-roles-primary);
          transition: transform 0.34s cubic-bezier(0.34, 1.56, 0.64, 1),
            background 0.22s ease,
            color 0.22s ease,
            box-shadow 0.22s ease;
        }
        .sp-step-card:hover .sp-step-badge {
          transform: scale(1.1) rotate(-6deg);
          background: linear-gradient(135deg, #2dd4bf 0%, #087e8b 100%);
          color: #ffffff;
          box-shadow: 0 6px 14px rgba(8, 126, 139, 0.28);
        }
        .sp-step-tag {
          background-color: rgba(8, 126, 139, 0.06);
          transition: background-color 0.2s ease;
        }
        .sp-step-card:hover .sp-step-tag {
          background-color: rgba(8, 126, 139, 0.12);
        }
        @media (prefers-reduced-motion: reduce) {
          .sp-step-card,
          .sp-step-badge,
          .sp-step-tag {
            transition: none !important;
          }
          .sp-step-card:hover,
          .sp-step-card:hover .sp-step-badge {
            transform: none !important;
          }
        }
      `}</style>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
        <div
          style={{
            textAlign: 'center',
            maxWidth: '580px',
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <h2
            id="school-participation-steps-heading"
            style={{
              fontFamily: 'var(--typography-headline-small-fontfamily)',
              fontSize: 'var(--typography-headline-small-fontsize)',
              fontWeight: 600,
              letterSpacing: '-0.02em',
              color: 'var(--color-roles-on-surface)',
              margin: 0,
            }}
          >
            How School Participation Works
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
            Parents can only use SchoolPass after their school has been set up and configured by authorised school staff.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '18px',
          }}
        >
          {PARTICIPATION_STEPS.map((item) => (
            <article
              key={item.step}
              className="sp-step-card"
              style={{
                borderRadius: '18px',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <span
                  className="sp-step-badge"
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '14px',
                    fontSize: '15px',
                    fontWeight: 800,
                    letterSpacing: '-0.01em',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {item.step}
                </span>
                <span
                  className="sp-step-tag"
                  style={{
                    padding: '3px 10px',
                    borderRadius: '999px',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: 'var(--color-roles-primary)',
                  }}
                >
                  {item.tag}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <h3
                  style={{
                    fontFamily: 'var(--typography-title-large-fontfamily)',
                    fontSize: '16.5px',
                    fontWeight: 700,
                    color: 'var(--color-roles-on-surface)',
                    margin: 0,
                    lineHeight: 1.3,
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
  );
}
