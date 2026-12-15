'use client';

import React, { useState } from 'react';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Who can register on SchoolPass?',
    answer:
      "SchoolPass is designed for parents and legal guardians of students enrolled at the school. Any parent or guardian can create an account using their name and email address to request access to their child's records.",
  },
  {
    question: 'What is a Student Number?',
    answer:
      "A Student Number is your child's official school identification number (for example, SP-2026-0001). It is used to identify the correct student and link your parent account to their verified school records.",
  },
  {
    question: 'How long does school approval take?',
    answer:
      'After you submit your registration and verify your email, school staff review the linking request to confirm your relationship with the student before granting access. Approval is handled directly by school staff during regular school hours to protect student data.',
  },
  {
    question: 'What happens if I cannot find my Student Number?',
    answer:
      "If you cannot locate your child's Student Number, please contact the school Front Desk. School staff can look up and confirm the official Student Number for verified parents and guardians.",
  },
];

export function LandingFaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <>
      <style>{`
        .sp-faq-card {
          background-color: var(--color-roles-surface);
          border: 1px solid rgba(8, 126, 139, 0.14);
          border-radius: 14px;
          box-shadow: 0 4px 14px rgba(0, 42, 47, 0.04);
          overflow: hidden;
          transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1),
            border-color 0.22s ease,
            box-shadow 0.24s ease,
            background-color 0.22s ease;
        }
        .sp-faq-card:hover {
          transform: translateY(-2px);
          border-color: rgba(8, 126, 139, 0.28);
          box-shadow: 0 10px 24px rgba(8, 126, 139, 0.08);
        }
        .sp-faq-card[data-open="true"] {
          border-color: rgba(8, 126, 139, 0.35);
          background-color: rgba(8, 126, 139, 0.025);
          box-shadow: 0 10px 26px rgba(8, 126, 139, 0.09);
        }
        .sp-faq-trigger {
          width: 100%;
          border: none;
          background: transparent;
          cursor: pointer;
          text-align: left;
          padding: 18px 22px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          font-family: var(--typography-title-medium-fontfamily);
          font-size: 15.5px;
          font-weight: 600;
          color: var(--color-roles-on-surface);
          transition: color 0.18s ease;
        }
        .sp-faq-trigger:focus-visible {
          outline: 2px solid var(--color-roles-primary);
          outline-offset: -2px;
          border-radius: 12px;
        }
        .sp-faq-trigger:hover,
        .sp-faq-card[data-open="true"] .sp-faq-trigger {
          color: var(--color-roles-primary);
        }
        .sp-faq-chevron-wrap {
          flex-shrink: 0;
          width: 30px;
          height: 30px;
          border-radius: 999px;
          background-color: rgba(8, 126, 139, 0.08);
          color: var(--color-roles-primary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: background-color 0.22s ease,
            color 0.22s ease,
            transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .sp-faq-trigger:hover .sp-faq-chevron-wrap {
          background-color: rgba(8, 126, 139, 0.14);
        }
        .sp-faq-card[data-open="true"] .sp-faq-chevron-wrap {
          background-color: var(--color-roles-primary);
          color: #ffffff;
          transform: rotate(180deg);
        }
        .sp-faq-collapse {
          display: grid;
          grid-template-rows: 0fr;
          opacity: 0;
          transition: grid-template-rows 0.32s cubic-bezier(0.16, 1, 0.3, 1),
            opacity 0.24s ease;
        }
        .sp-faq-card[data-open="true"] .sp-faq-collapse {
          grid-template-rows: 1fr;
          opacity: 1;
        }
        .sp-faq-collapse-inner {
          overflow: hidden;
        }
        .sp-faq-answer {
          padding: 14px 22px 20px 22px;
          border-top: 1px solid rgba(8, 126, 139, 0.1);
          font-family: var(--typography-body-medium-fontfamily);
          font-size: 14px;
          line-height: 1.6;
          color: var(--color-roles-on-surface-variant);
          margin: 0;
        }
        @media (prefers-reduced-motion: reduce) {
          .sp-faq-card,
          .sp-faq-chevron-wrap,
          .sp-faq-collapse {
            transition: none;
          }
          .sp-faq-card:hover {
            transform: none;
          }
        }
      `}</style>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          width: '100%',
        }}
      >
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          const panelId = `sp-faq-panel-${idx}`;
          const triggerId = `sp-faq-trigger-${idx}`;

          return (
            <div key={item.question} className="sp-faq-card" data-open={isOpen}>
              <h3 style={{ margin: 0 }}>
                <button
                  id={triggerId}
                  type="button"
                  className="sp-faq-trigger"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                >
                  <span>{item.question}</span>
                  <span className="sp-faq-chevron-wrap" aria-hidden="true">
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
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </span>
                </button>
              </h3>

              <div
                id={panelId}
                role="region"
                aria-labelledby={triggerId}
                aria-hidden={!isOpen}
                className="sp-faq-collapse"
              >
                <div className="sp-faq-collapse-inner">
                  <p className="sp-faq-answer">{item.answer}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
