'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ASK_THE_SCHOOL_COPY, type ApprovedQuestionItem } from '@/lib/errors/strings';

export function AskSchoolQuestions() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);
  const [typedInput, setTypedInput] = useState('');
  const [submittedTypedQuestion, setSubmittedTypedQuestion] = useState<string | null>(null);
  const [typedAnswer, setTypedAnswer] = useState<string | null>(null);
  const [isPrivateRefusal, setIsPrivateRefusal] = useState(false);
  const [isFallback, setIsFallback] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reportedMap, setReportedMap] = useState<Record<string, boolean>>({});

  const allQuestions = ASK_THE_SCHOOL_COPY.QUESTIONS;
  const initialQuestions = allQuestions.slice(0, 4);
  const remainingQuestions = allQuestions.slice(4);
  const visibleQuestions = isExpanded ? allQuestions : initialQuestions;

  // Mutual exclusivity: only one answer open at a time across tapped and typed questions
  const handleToggleTappedQuestion = (id: string) => {
    setActiveQuestionId((prev) => (prev === id ? null : id));
  };

  const handleToggleTypedQuestion = () => {
    setActiveQuestionId((prev) => (prev === 'typed' ? null : 'typed'));
  };

  const handleToggleExpanded = () => {
    setIsExpanded((prev) => {
      const nextExpanded = !prev;
      if (!nextExpanded) {
        // When collapsing, close any open answer that gets hidden (questions 5 to 8)
        if (activeQuestionId && remainingQuestions.some((q) => q.id === activeQuestionId)) {
          setActiveQuestionId(null);
        }
      }
      return nextExpanded;
    });
  };

  const handleReport = (id: string) => {
    setReportedMap((prev) => ({ ...prev, [id]: true }));
  };

  // Submit typed question: sends message to /api/chat route
  const handleAskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = typedInput.trim();
    if (!trimmed || isSubmitting) return;

    setSubmittedTypedQuestion(trimmed);
    setActiveQuestionId('typed');
    setTypedInput('');
    setIsSubmitting(true);
    setReportedMap((prev) => ({ ...prev, typed: false }));

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setTypedAnswer(
          data.error ||
          "I couldn't find an approved answer to this. You can ask the school office."
        );
        setIsFallback(true);
        setIsPrivateRefusal(false);
      } else {
        setTypedAnswer(data.answer);
        setIsPrivateRefusal(Boolean(data.isPrivateRecordsRefusal));
        setIsFallback(Boolean(data.isFallback));
      }
    } catch {
      setTypedAnswer(
        "I couldn't find an approved answer to this. You can ask the school office."
      );
      setIsFallback(true);
      setIsPrivateRefusal(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAskDisabled = !typedInput.trim() || isSubmitting;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        width: '100%',
        marginTop: '8px',
      }}
    >
      {/* Inline Keyframes for reliable loading spinner rendering */}
      <style>{`
        @keyframes schoolpass-spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>

      {/* Suggested Questions List */}
      <div
        role="region"
        aria-label="Approved school questions"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        {visibleQuestions.map((item: ApprovedQuestionItem, index: number) => {
          const isOpen = activeQuestionId === item.id;
          const answerId = `ask-school-answer-${item.id}`;
          const questionBtnId = `ask-school-question-${item.id}`;
          const isReported = Boolean(reportedMap[item.id]);

          return (
            <div
              key={item.id}
              style={{
                borderRadius: '6px',
                border: isOpen
                  ? '1px solid var(--color-roles-primary, #0284c7)'
                  : '1px solid var(--color-roles-outline-color, #e2e8f0)',
                backgroundColor: isOpen
                  ? 'var(--color-roles-surface, #ffffff)'
                  : 'var(--color-roles-surface-variant, #f8fafc)',
                overflow: 'hidden',
                transition: 'border-color 0.15s ease, background-color 0.15s ease',
              }}
            >
              <button
                id={questionBtnId}
                type="button"
                onClick={() => handleToggleTappedQuestion(item.id)}
                aria-expanded={isOpen}
                aria-controls={answerId}
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  background: 'none',
                  border: 'none',
                  textAlign: 'left',
                  cursor: 'pointer',
                  color: 'var(--color-roles-on-surface, #0f172a)',
                  fontFamily: 'inherit',
                  fontSize: '13px',
                  fontWeight: 600,
                  outline: 'none',
                }}
              >
                <span>
                  <span
                    style={{
                      color: 'var(--color-roles-on-surface-variant, #64748b)',
                      marginRight: '6px',
                      fontWeight: 500,
                    }}
                  >
                    {index + 1}.
                  </span>
                  {item.question}
                </span>

                <span
                  aria-hidden="true"
                  style={{
                    fontSize: '16px',
                    fontWeight: 600,
                    color: 'var(--color-roles-primary, #0284c7)',
                    transform: isOpen ? 'rotate(45deg)' : 'none',
                    transition: 'transform 0.15s ease',
                    userSelect: 'none',
                    lineHeight: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '18px',
                    height: '18px',
                    flexShrink: 0,
                  }}
                >
                  +
                </span>
              </button>

              {isOpen && (
                <div
                  id={answerId}
                  role="region"
                  aria-labelledby={questionBtnId}
                  style={{
                    padding: '12px 14px 14px 28px',
                    fontSize: '13px',
                    lineHeight: 1.6,
                    color: 'var(--color-roles-on-surface-variant, #475569)',
                    borderTop: '1px solid var(--color-roles-outline-variant, #f1f5f9)',
                    backgroundColor: 'var(--color-roles-surface, #ffffff)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <p style={{ margin: 0, color: 'var(--color-roles-on-surface, #1e293b)' }}>
                    {item.answer}
                  </p>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      paddingTop: '6px',
                      borderTop: '1px dashed var(--color-roles-outline-variant, #f1f5f9)',
                    }}
                  >
                    <button
                      type="button"
                      disabled={isReported}
                      onClick={() => handleReport(item.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        fontSize: '11px',
                        color: isReported ? '#16a34a' : 'var(--color-roles-on-surface-variant, #64748b)',
                        cursor: isReported ? 'default' : 'pointer',
                        textDecoration: isReported ? 'none' : 'underline',
                      }}
                    >
                      {isReported ? '✓ Report submitted for staff review' : 'Report an incorrect answer'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Toggle Link: "more questions" / "fewer questions" */}
      <div>
        <button
          type="button"
          onClick={handleToggleExpanded}
          aria-expanded={isExpanded}
          style={{
            background: 'none',
            border: 'none',
            padding: '4px 0',
            color: 'var(--color-roles-primary, #0284c7)',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
            textDecoration: 'underline',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          <span>
            {isExpanded
              ? ASK_THE_SCHOOL_COPY.FEWER_QUESTIONS
              : ASK_THE_SCHOOL_COPY.MORE_QUESTIONS}
          </span>
          <span aria-hidden="true" style={{ fontSize: '12px' }}>
            {isExpanded ? '↑' : '↓'}
          </span>
        </button>
      </div>

      {/* Typed Question Card (Only one answer open between tapped and typed) */}
      {submittedTypedQuestion && (
        <div
          style={{
            marginTop: '6px',
            borderRadius: '6px',
            border: activeQuestionId === 'typed'
              ? '1px solid var(--color-roles-primary, #0284c7)'
              : '1px solid var(--color-roles-outline-color, #e2e8f0)',
            backgroundColor: 'var(--color-roles-surface-variant, #f8fafc)',
            overflow: 'hidden',
            transition: 'border-color 0.15s ease',
          }}
        >
          <button
            type="button"
            onClick={handleToggleTypedQuestion}
            aria-expanded={activeQuestionId === 'typed'}
            aria-controls="typed-question-answer"
            style={{
              width: '100%',
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              background: 'none',
              border: 'none',
              textAlign: 'left',
              cursor: 'pointer',
              color: 'var(--color-roles-on-surface, #0f172a)',
              fontFamily: 'inherit',
              fontSize: '13px',
              fontWeight: 600,
              outline: 'none',
            }}
          >
            <span>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  color: 'var(--color-roles-primary, #0284c7)',
                  backgroundColor: 'rgba(2, 132, 199, 0.1)',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  marginRight: '8px',
                }}
              >
                Your Question
              </span>
              &ldquo;{submittedTypedQuestion}&rdquo;
            </span>

            <span
              aria-hidden="true"
              style={{
                fontSize: '16px',
                fontWeight: 600,
                color: 'var(--color-roles-primary, #0284c7)',
                transform: activeQuestionId === 'typed' ? 'rotate(45deg)' : 'none',
                transition: 'transform 0.15s ease',
                userSelect: 'none',
                lineHeight: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '18px',
                height: '18px',
                flexShrink: 0,
              }}
            >
              +
            </span>
          </button>

          {activeQuestionId === 'typed' && (
            <div
              id="typed-question-answer"
              role="region"
              aria-label="Response for typed question"
              style={{
                padding: '12px 14px 16px',
                fontSize: '13px',
                lineHeight: 1.5,
                color: 'var(--color-roles-on-surface, #334155)',
                borderTop: '1px solid var(--color-roles-outline-variant, #e2e8f0)',
                backgroundColor: 'var(--color-roles-surface, #ffffff)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              {isSubmitting ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    color: 'var(--color-roles-primary, #0284c7)',
                    padding: '8px 0',
                    fontSize: '13px',
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      animation: 'schoolpass-spin 1s linear infinite',
                      flexShrink: 0,
                    }}
                  >
                    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                  </svg>
                  <span>Checking official school information...</span>
                </div>
              ) : isPrivateRefusal ? (
                <>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: '15px', color: '#e65100', lineHeight: 1.2 }}>ℹ</span>
                    <p style={{ margin: 0, color: 'var(--color-roles-on-surface, #1e293b)' }}>
                      {typedAnswer || ASK_THE_SCHOOL_COPY.STANDARD_RECORDS_REFUSAL}
                    </p>
                  </div>

                  {/* Navigation Action Links */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px',
                      flexWrap: 'wrap',
                      paddingTop: '8px',
                      borderTop: '1px dashed var(--color-roles-outline-variant, #e2e8f0)',
                    }}
                  >
                    <Link
                      href="/records"
                      style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        color: 'var(--color-roles-primary, #0284c7)',
                        textDecoration: 'none',
                      }}
                    >
                      {ASK_THE_SCHOOL_COPY.RECORDS_LINK_LABEL} &rarr;
                    </Link>

                    <Link
                      href="/office"
                      style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        color: 'var(--color-roles-secondary, #475569)',
                        textDecoration: 'none',
                      }}
                    >
                      {ASK_THE_SCHOOL_COPY.OFFICE_LINK_LABEL} &rarr;
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                    <p style={{ margin: 0, whiteSpace: 'pre-wrap', color: 'var(--color-roles-on-surface, #1e293b)' }}>
                      {typedAnswer || ASK_THE_SCHOOL_COPY.STANDARD_RECORDS_REFUSAL}
                    </p>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      flexWrap: 'wrap',
                      paddingTop: '8px',
                      borderTop: '1px dashed var(--color-roles-outline-variant, #e2e8f0)',
                    }}
                  >
                    {isFallback && (
                      <Link
                        href="/office"
                        style={{
                          fontSize: '12px',
                          fontWeight: 600,
                          color: 'var(--color-roles-primary, #0284c7)',
                          textDecoration: 'none',
                        }}
                      >
                        {ASK_THE_SCHOOL_COPY.OFFICE_LINK_LABEL} &rarr;
                      </Link>
                    )}

                    <button
                      type="button"
                      disabled={Boolean(reportedMap.typed)}
                      onClick={() => handleReport('typed')}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        fontSize: '11px',
                        color: reportedMap.typed ? '#16a34a' : 'var(--color-roles-on-surface-variant, #64748b)',
                        cursor: reportedMap.typed ? 'default' : 'pointer',
                        textDecoration: reportedMap.typed ? 'none' : 'underline',
                      }}
                    >
                      {reportedMap.typed ? '✓ Report submitted for staff review' : 'Report an incorrect answer'}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Typed Question Input Box */}
      <form
        onSubmit={handleAskSubmit}
        style={{
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
          marginTop: '12px',
          paddingTop: '12px',
          borderTop: '1px solid var(--color-roles-outline-variant, #e2e8f0)',
          flexWrap: 'wrap',
        }}
      >
        <input
          type="text"
          value={typedInput}
          onChange={(e) => setTypedInput(e.target.value)}
          placeholder={ASK_THE_SCHOOL_COPY.INPUT_PLACEHOLDER}
          aria-label={ASK_THE_SCHOOL_COPY.INPUT_LABEL}
          style={{
            flex: '1 1 240px',
            padding: '10px 14px',
            fontSize: '13px',
            borderRadius: '6px',
            border: '1px solid var(--color-roles-outline-color, #cbd5e1)',
            backgroundColor: 'var(--color-roles-surface, #ffffff)',
            color: 'var(--color-roles-on-surface, #0f172a)',
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />

        <button
          type="submit"
          disabled={isAskDisabled}
          style={{
            padding: '10px 20px',
            fontSize: '13px',
            fontWeight: 600,
            borderRadius: '6px',
            border: 'none',
            backgroundColor: 'var(--color-roles-primary, #0284c7)',
            color: 'var(--color-roles-on-primary, #ffffff)',
            cursor: isAskDisabled ? 'not-allowed' : 'pointer',
            opacity: isAskDisabled ? 0.45 : 1,
            transition: 'opacity 0.15s ease, background-color 0.15s ease',
            whiteSpace: 'nowrap',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            minHeight: '39px',
          }}
        >
          {isSubmitting ? (
            <>
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ animation: 'schoolpass-spin 1s linear infinite' }}
              >
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
              <span>Checking...</span>
            </>
          ) : (
            ASK_THE_SCHOOL_COPY.ASK_BUTTON
          )}
        </button>
      </form>
    </div>
  );
}
