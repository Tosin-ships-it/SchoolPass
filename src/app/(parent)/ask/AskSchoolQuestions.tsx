'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ASK_THE_SCHOOL_COPY,
  ERROR_STRINGS,
  type ApprovedQuestionItem,
} from '@/lib/errors/strings';

type ReportReasonCode = 'WRONG' | 'OUTDATED' | 'NO_ANSWER' | 'OTHER';

const REPORT_REASON_OPTIONS: ReadonlyArray<{ value: ReportReasonCode; label: string }> = [
  { value: 'WRONG', label: 'Wrong information' },
  { value: 'OUTDATED', label: 'Outdated information' },
  { value: 'NO_ANSWER', label: "Didn't answer my question" },
  { value: 'OTHER', label: 'Other' },
];

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  questionText?: string;
  isPrivateRefusal?: boolean;
  isFallback?: boolean;
}

interface AskSchoolQuestionsProps {
  onOpenOffice?: (question?: string) => void;
}

export function AskSchoolQuestions({ onOpenOffice }: AskSchoolQuestionsProps = {}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);
  const [typedInput, setTypedInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxHeight = 160;
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
    el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }, [typedInput]);
  const [conversationTurns, setConversationTurns] = useState<ChatTurn[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reportedMap, setReportedMap] = useState<Record<string, boolean>>({});
  const [reportingTargetId, setReportingTargetId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<ReportReasonCode>('WRONG');
  const [reportNote, setReportNote] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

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

  const openReportPicker = (id: string) => {
    setReportingTargetId(id);
    setReportReason('WRONG');
    setReportNote('');
    setReportError(null);
  };

  const handleReportSubmit = async (
    id: string,
    questionText: string,
    answerText: string
  ) => {
    if (reportSubmitting) return;
    setReportSubmitting(true);
    setReportError(null);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: questionText,
          answer: answerText,
          reason: reportReason,
          note: reportNote.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setReportError(json.error || ERROR_STRINGS.GENERIC_RETRY);
        return;
      }
      setReportedMap((prev) => ({ ...prev, [id]: true }));
      setReportingTargetId(null);
      setReportNote('');
    } catch {
      setReportError(ERROR_STRINGS.GENERIC_RETRY);
    } finally {
      setReportSubmitting(false);
    }
  };

  const renderReportPanel = (id: string, questionText: string, answerText: string) => {
    const isReported = Boolean(reportedMap[id]);
    const isPicking = reportingTargetId === id;

    if (isReported) {
      return (
        <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#047857' }}>
          ✓ Report submitted for staff review
        </span>
      );
    }

    if (!isPicking) {
      return (
        <button
          type="button"
          onClick={() => openReportPicker(id)}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            fontSize: '11.5px',
            fontWeight: 500,
            color: 'var(--color-roles-on-surface-variant)',
            cursor: 'pointer',
            textDecoration: 'underline',
            textUnderlineOffset: '3px',
          }}
        >
          Report an incorrect answer
        </button>
      );
    }

    return (
      <div
        style={{
          width: '100%',
          marginTop: '4px',
          padding: '10px 12px',
          borderRadius: '8px',
          backgroundColor: 'var(--color-roles-background)',
          border: '1px solid var(--color-roles-outline-color)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-roles-on-surface)' }}>
          Why are you reporting this answer?
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {REPORT_REASON_OPTIONS.map((opt) => {
            const active = reportReason === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setReportReason(opt.value)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: active
                    ? '1.5px solid var(--color-roles-primary)'
                    : '1px solid var(--color-roles-outline-color)',
                  backgroundColor: active
                    ? 'rgba(8, 126, 139, 0.1)'
                    : 'var(--color-roles-surface)',
                  color: active
                    ? 'var(--color-roles-primary)'
                    : 'var(--color-roles-on-surface-variant)',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        <input
          type="text"
          value={reportNote}
          onChange={(e) => setReportNote(e.target.value)}
          maxLength={500}
          placeholder="Optional note for school staff..."
          aria-label="Optional note for school staff"
          style={{
            width: '100%',
            padding: '7px 10px',
            fontSize: '12px',
            borderRadius: '6px',
            border: '1px solid var(--color-roles-outline-color)',
            backgroundColor: 'var(--color-roles-surface)',
            color: 'var(--color-roles-on-surface)',
            boxSizing: 'border-box',
          }}
        />
        {reportError && (
          <div style={{ fontSize: '11.5px', color: 'var(--color-roles-error)' }}>
            {reportError}
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setReportingTargetId(null)}
            style={{
              padding: '5px 12px',
              borderRadius: '6px',
              border: '1px solid var(--color-roles-outline-color)',
              backgroundColor: 'var(--color-roles-surface)',
              color: 'var(--color-roles-on-surface-variant)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={reportSubmitting}
            onClick={() => handleReportSubmit(id, questionText, answerText)}
            style={{
              padding: '5px 12px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: 'var(--color-roles-primary)',
              color: '#ffffff',
              fontSize: '12px',
              fontWeight: 600,
              cursor: reportSubmitting ? 'wait' : 'pointer',
              opacity: reportSubmitting ? 0.65 : 1,
            }}
          >
            {reportSubmitting ? 'Submitting...' : 'Submit report'}
          </button>
        </div>
      </div>
    );
  };

  const handleClearConversation = () => {
    setConversationTurns([]);
    setActiveQuestionId((prev) => (prev === 'typed' ? null : prev));
  };

  // Submit typed question: sends message + active conversation history to /api/chat
  const handleAskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = typedInput.trim();
    if (!trimmed || isSubmitting) return;

    const historyPayload = conversationTurns
      .filter((t) => !t.isPrivateRefusal && !t.isFallback)
      .slice(-10)
      .map((t) => ({ role: t.role, content: t.content }));

    const userTurnId = `user-${Date.now()}`;
    const assistantTurnId = `assistant-${Date.now()}`;

    setConversationTurns((prev) => [
      ...prev,
      { id: userTurnId, role: 'user', content: trimmed },
    ]);
    setActiveQuestionId('typed');
    setTypedInput('');
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, history: historyPayload }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setConversationTurns((prev) => [
          ...prev,
          {
            id: assistantTurnId,
            role: 'assistant',
            content:
              data.error ||
              "I couldn't find an approved answer to this. You can ask the school office.",
            questionText: trimmed,
            isFallback: true,
            isPrivateRefusal: false,
          },
        ]);
      } else {
        setConversationTurns((prev) => [
          ...prev,
          {
            id: assistantTurnId,
            role: 'assistant',
            content: data.answer,
            questionText: trimmed,
            isPrivateRefusal: Boolean(data.isPrivateRecordsRefusal),
            isFallback: Boolean(data.isFallback),
          },
        ]);
      }
    } catch {
      setConversationTurns((prev) => [
        ...prev,
        {
          id: assistantTurnId,
          role: 'assistant',
          content:
            "I couldn't find an approved answer to this. You can ask the school office.",
          questionText: trimmed,
          isFallback: true,
          isPrivateRefusal: false,
        },
      ]);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAskDisabled = !typedInput.trim() || isSubmitting;

  const activePresetItem =
    activeQuestionId && activeQuestionId !== 'typed'
      ? allQuestions.find((q) => q.id === activeQuestionId) || null
      : null;

  const hasConversation = conversationTurns.length > 0;
  const latestUserQuestion =
    [...conversationTurns].reverse().find((t) => t.role === 'user')?.content || null;
  const isTypedActive = activeQuestionId === 'typed' && hasConversation;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        width: '100%',
      }}
    >
      {/* Inline Keyframes for reliable loading spinner rendering */}
      <style>{`
        @keyframes schoolpass-spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>

      {/* 1. Suggested Questions: 2-Column Interactive Prompt Grid */}
      <div
        role="region"
        aria-label="Approved school questions"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '10px',
        }}
      >
        {visibleQuestions.map((item: ApprovedQuestionItem) => {
          const isOpen = activeQuestionId === item.id;
          const questionBtnId = `ask-school-question-${item.id}`;

          return (
            <button
              key={item.id}
              id={questionBtnId}
              type="button"
              onClick={() => handleToggleTappedQuestion(item.id)}
              aria-expanded={isOpen}
              aria-controls={isOpen ? 'ask-school-active-answer' : undefined}
              style={{
                width: '100%',
                padding: '13px 15px',
                borderRadius: '10px',
                border: isOpen
                  ? '1.5px solid var(--color-roles-primary)'
                  : '1px solid var(--color-roles-outline-color)',
                backgroundColor: isOpen
                  ? 'rgba(8, 126, 139, 0.08)'
                  : 'var(--color-roles-background)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                textAlign: 'left',
                cursor: 'pointer',
                color: isOpen
                  ? 'var(--color-roles-primary)'
                  : 'var(--color-roles-on-surface)',
                fontFamily: 'inherit',
                fontSize: '13px',
                fontWeight: 600,
                lineHeight: 1.4,
                transition: 'border-color 0.15s ease, background-color 0.15s ease',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <span
                  aria-hidden="true"
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '7px',
                    backgroundColor: isOpen
                      ? 'var(--color-roles-primary)'
                      : 'rgba(8, 126, 139, 0.1)',
                    color: isOpen ? '#ffffff' : 'var(--color-roles-primary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </span>
                <span>{item.question}</span>
              </span>

              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                style={{
                  flexShrink: 0,
                  opacity: isOpen ? 1 : 0.45,
                  color: 'var(--color-roles-primary)',
                }}
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          );
        })}
      </div>

      {/* Toggle Row + Reopen Last Typed Question Pill */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <button
          type="button"
          onClick={handleToggleExpanded}
          aria-expanded={isExpanded}
          style={{
            backgroundColor: 'transparent',
            border: '1px solid var(--color-roles-outline-color)',
            borderRadius: '999px',
            padding: '5px 12px',
            color: 'var(--color-roles-on-surface-variant)',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
          }}
        >
          <span>
            {isExpanded
              ? ASK_THE_SCHOOL_COPY.FEWER_QUESTIONS
              : ASK_THE_SCHOOL_COPY.MORE_QUESTIONS}
          </span>
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{
              transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s ease',
            }}
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

        {hasConversation && !isTypedActive && latestUserQuestion && (
          <button
            type="button"
            onClick={handleToggleTypedQuestion}
            style={{
              backgroundColor: 'rgba(8, 126, 139, 0.08)',
              border: '1px solid rgba(8, 126, 139, 0.18)',
              borderRadius: '999px',
              padding: '5px 12px',
              color: 'var(--color-roles-primary)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              maxWidth: '100%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            Return to conversation: &ldquo;{latestUserQuestion}&rdquo;
          </button>
        )}
      </div>

      {/* 2. Dedicated Answer Spotlight Card (Only one answer/thread open at a time) */}
      {(activePresetItem || isTypedActive) && (
        <div
          id="ask-school-active-answer"
          role="region"
          aria-live="polite"
          style={{
            borderRadius: '12px',
            border: '1.5px solid rgba(8, 126, 139, 0.28)',
            backgroundColor: 'rgba(8, 126, 139, 0.04)',
            padding: '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {/* Answer Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
              <span
                style={{
                  alignSelf: 'flex-start',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--color-roles-primary)',
                  backgroundColor: 'rgba(8, 126, 139, 0.12)',
                  padding: '2px 8px',
                  borderRadius: '999px',
                }}
              >
                {isTypedActive ? 'Conversation' : 'Approved School Answer'}
              </span>
              <div
                style={{
                  fontSize: '14px',
                  fontWeight: 700,
                  color: 'var(--color-roles-on-surface)',
                  lineHeight: 1.35,
                }}
              >
                {isTypedActive
                  ? 'Ask follow-up questions below using the context of this thread.'
                  : activePresetItem?.question}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
              {isTypedActive && (
                <button
                  type="button"
                  onClick={handleClearConversation}
                  style={{
                    height: '28px',
                    padding: '0 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-roles-outline-color)',
                    backgroundColor: 'var(--color-roles-surface)',
                    color: 'var(--color-roles-on-surface-variant)',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Clear chat
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveQuestionId(null)}
                aria-label="Close answer"
                title="Close answer"
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-surface)',
                  color: 'var(--color-roles-on-surface-variant)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <svg
                  width="14"
                  height="14"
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
              </button>
            </div>
          </div>

          {/* Answer Body */}
          {activePresetItem ? (
            <div
              style={{
                backgroundColor: 'var(--color-roles-surface)',
                border: '1px solid var(--color-roles-outline-variant)',
                borderRadius: '8px',
                padding: '14px 16px',
                fontSize: '13.5px',
                lineHeight: 1.65,
                color: 'var(--color-roles-on-surface)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <p style={{ margin: 0 }}>{activePresetItem.answer}</p>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  paddingTop: '8px',
                  borderTop: '1px dashed var(--color-roles-outline-variant)',
                }}
              >
                {renderReportPanel(
                  activePresetItem.id,
                  activePresetItem.question,
                  activePresetItem.answer
                )}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {conversationTurns.map((turn) => {
                if (turn.role === 'user') {
                  return (
                    <div
                      key={turn.id}
                      style={{
                        alignSelf: 'flex-end',
                        maxWidth: '85%',
                        backgroundColor: 'var(--color-roles-primary)',
                        color: '#ffffff',
                        padding: '10px 14px',
                        borderRadius: '12px 12px 3px 12px',
                        fontSize: '13.5px',
                        lineHeight: 1.5,
                        fontWeight: 500,
                      }}
                    >
                      {turn.content}
                    </div>
                  );
                }

                return (
                  <div
                    key={turn.id}
                    style={{
                      alignSelf: 'flex-start',
                      width: '100%',
                      backgroundColor: 'var(--color-roles-surface)',
                      border: '1px solid var(--color-roles-outline-variant)',
                      borderRadius: '10px',
                      padding: '13px 15px',
                      fontSize: '13.5px',
                      lineHeight: 1.65,
                      color: 'var(--color-roles-on-surface)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      boxSizing: 'border-box',
                    }}
                  >
                    {turn.isPrivateRefusal ? (
                      <>
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                          <span
                            style={{
                              width: '22px',
                              height: '22px',
                              borderRadius: '999px',
                              backgroundColor: 'rgba(217, 119, 6, 0.12)',
                              color: '#b45309',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              marginTop: '1px',
                            }}
                            aria-hidden="true"
                          >
                            <svg
                              width="13"
                              height="13"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <circle cx="12" cy="12" r="10" />
                              <line x1="12" y1="16" x2="12" y2="12" />
                              <line x1="12" y1="8" x2="12.01" y2="8" />
                            </svg>
                          </span>
                          <p style={{ margin: 0 }}>{turn.content}</p>
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            flexWrap: 'wrap',
                            paddingTop: '8px',
                            borderTop: '1px dashed var(--color-roles-outline-variant)',
                          }}
                        >
                          <Link
                            href="/records"
                            style={{
                              fontSize: '12px',
                              fontWeight: 600,
                              color: 'var(--color-roles-primary)',
                              backgroundColor: 'rgba(8, 126, 139, 0.08)',
                              border: '1px solid rgba(8, 126, 139, 0.18)',
                              padding: '5px 11px',
                              borderRadius: '6px',
                              textDecoration: 'none',
                            }}
                          >
                            {ASK_THE_SCHOOL_COPY.RECORDS_LINK_LABEL} &rarr;
                          </Link>

                          {onOpenOffice ? (
                            <button
                              type="button"
                              onClick={() => onOpenOffice(turn.questionText)}
                              style={{
                                fontSize: '12px',
                                fontWeight: 600,
                                color: 'var(--color-roles-on-surface-variant)',
                                backgroundColor: 'var(--color-roles-background)',
                                border: '1px solid var(--color-roles-outline-color)',
                                padding: '5px 11px',
                                borderRadius: '6px',
                                cursor: 'pointer',
                              }}
                            >
                              {ASK_THE_SCHOOL_COPY.OFFICE_LINK_LABEL} &rarr;
                            </button>
                          ) : (
                            <Link
                              href={
                                turn.questionText
                                  ? `/office?q=${encodeURIComponent(turn.questionText)}`
                                  : '/office'
                              }
                              style={{
                                fontSize: '12px',
                                fontWeight: 600,
                                color: 'var(--color-roles-on-surface-variant)',
                                backgroundColor: 'var(--color-roles-background)',
                                border: '1px solid var(--color-roles-outline-color)',
                                padding: '5px 11px',
                                borderRadius: '6px',
                                textDecoration: 'none',
                              }}
                            >
                              {ASK_THE_SCHOOL_COPY.OFFICE_LINK_LABEL} &rarr;
                            </Link>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{turn.content}</p>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                            flexWrap: 'wrap',
                            paddingTop: '8px',
                            borderTop: '1px dashed var(--color-roles-outline-variant)',
                          }}
                        >
                          {turn.isFallback ? (
                            onOpenOffice ? (
                              <button
                                type="button"
                                onClick={() => onOpenOffice(turn.questionText)}
                                style={{
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  color: 'var(--color-roles-primary)',
                                  backgroundColor: 'rgba(8, 126, 139, 0.08)',
                                  border: '1px solid rgba(8, 126, 139, 0.18)',
                                  padding: '5px 11px',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                }}
                              >
                                {ASK_THE_SCHOOL_COPY.OFFICE_LINK_LABEL} &rarr;
                              </button>
                            ) : (
                              <Link
                                href={
                                  turn.questionText
                                    ? `/office?q=${encodeURIComponent(turn.questionText)}`
                                    : '/office'
                                }
                                style={{
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  color: 'var(--color-roles-primary)',
                                  backgroundColor: 'rgba(8, 126, 139, 0.08)',
                                  border: '1px solid rgba(8, 126, 139, 0.18)',
                                  padding: '5px 11px',
                                  borderRadius: '6px',
                                  textDecoration: 'none',
                                }}
                              >
                                {ASK_THE_SCHOOL_COPY.OFFICE_LINK_LABEL} &rarr;
                              </Link>
                            )
                          ) : (
                            <span />
                          )}

                          {renderReportPanel(
                            turn.id,
                            turn.questionText || latestUserQuestion || 'Parent question',
                            turn.content
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}

              {isSubmitting && (
                <div
                  style={{
                    backgroundColor: 'var(--color-roles-surface)',
                    border: '1px solid var(--color-roles-outline-variant)',
                    borderRadius: '10px',
                    padding: '12px 15px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    color: 'var(--color-roles-primary)',
                    fontSize: '13px',
                    fontWeight: 500,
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
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. Typed Question Composer Bar */}
      <form
        onSubmit={handleAskSubmit}
        style={{
          display: 'flex',
          gap: '10px',
          alignItems: 'flex-end',
          marginTop: '2px',
          padding: '7px 7px 7px 16px',
          borderRadius: '14px',
          border: '1.5px solid var(--color-roles-outline-color)',
          backgroundColor: 'var(--color-roles-surface)',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
          flexWrap: 'wrap',
        }}
      >
        <textarea
          ref={textareaRef}
          rows={1}
          value={typedInput}
          onChange={(e) => setTypedInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (!isAskDisabled) {
                e.currentTarget.form?.requestSubmit();
              }
            }
          }}
          placeholder={ASK_THE_SCHOOL_COPY.INPUT_PLACEHOLDER}
          aria-label={ASK_THE_SCHOOL_COPY.INPUT_LABEL}
          style={{
            flex: '1 1 200px',
            padding: '8px 0',
            fontSize: '13.5px',
            lineHeight: 1.5,
            fontFamily: 'inherit',
            border: 'none',
            backgroundColor: 'transparent',
            color: 'var(--color-roles-on-surface)',
            outline: 'none',
            boxSizing: 'border-box',
            resize: 'none',
            maxHeight: '160px',
            overflowY: 'hidden',
          }}
        />

        <button
          type="submit"
          disabled={isAskDisabled}
          style={{
            height: '38px',
            padding: '0 18px',
            fontSize: '13px',
            fontWeight: 700,
            borderRadius: '999px',
            border: 'none',
            backgroundColor: isAskDisabled
              ? 'var(--color-roles-outline-variant)'
              : 'var(--color-roles-primary)',
            color: isAskDisabled
              ? 'var(--color-roles-on-surface-variant)'
              : '#ffffff',
            cursor: isAskDisabled ? 'not-allowed' : 'pointer',
            boxShadow: isAskDisabled ? 'none' : '0 2px 6px rgba(8, 126, 139, 0.22)',
            transition: 'background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease',
            whiteSpace: 'nowrap',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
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
              <span>Sending...</span>
            </>
          ) : (
            <>
              <span>{ASK_THE_SCHOOL_COPY.ASK_BUTTON}</span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </>
          )}
        </button>
      </form>

      <p
        style={{
          margin: 0,
          fontSize: '11.5px',
          color: 'var(--color-roles-on-surface-variant)',
          lineHeight: 1.45,
        }}
      >
        {(() => {
          const notice = ERROR_STRINGS.SENSITIVE_INFO_NOTICE;
          const recordsTarget = "My Child's Records";
          const officeTarget = 'Ask the Office';
          const recordsIdx = notice.indexOf(recordsTarget);
          const officeIdx = notice.indexOf(officeTarget);
          if (recordsIdx === -1 || officeIdx === -1 || recordsIdx >= officeIdx) {
            return notice;
          }
          const linkStyle: React.CSSProperties = {
            color: 'var(--color-roles-primary)',
            fontWeight: 600,
            textDecoration: 'underline',
            textUnderlineOffset: '2px',
          };
          return (
            <>
              {notice.slice(0, recordsIdx)}
              <Link href="/records" style={linkStyle}>
                {recordsTarget}
              </Link>
              {notice.slice(recordsIdx + recordsTarget.length, officeIdx)}
              <Link href="/office" style={linkStyle}>
                {officeTarget}
              </Link>
              {notice.slice(officeIdx + officeTarget.length)}
            </>
          );
        })()}
      </p>
    </div>
  );
}
