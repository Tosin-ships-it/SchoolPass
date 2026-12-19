'use client';

import React, { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import type { IntendingStudentRecord, StaffSummary } from '@/lib/auth';
import {
  registerIntendingStudentAction,
  searchIntendingStudentsAction,
  toggleStaffFrontDeskAction,
  updateIntendingStudentAction,
  type IntakeErrorCode,
} from './actions';
import { updateStaffAccountAccessAction } from '../staff-accounts/actions';

type StaffPermissionRole = 'STAFF' | 'FRONT_DESK' | 'ADMIN';

function getStaffPermissionLabel(role: StaffPermissionRole): string {
  if (role === 'ADMIN') return 'Admin';
  if (role === 'FRONT_DESK') return 'Front Desk';
  return 'Staff';
}
import {
  INTAKE_FIELD_NAMES,
  firstIntakeErrorField,
  validateIntakeForm,
  validateIntakeField,
  type IntakeFieldErrors,
  type IntakeFieldName,
} from './intakeValidation';

interface Props {
  initialStudents: IntendingStudentRecord[];
  staffRole: string;
  staffList?: StaffSummary[];
  availableClasses?: string[];
  availableSessions?: string[];
}

type IntakeFailureCode = IntakeErrorCode | 'network';

interface IntakeFailureState {
  code: IntakeFailureCode;
  message?: string;
  retryAfterSeconds?: number;
}

interface IntakeModalProps {
  open: boolean;
  variant: 'success' | 'error';
  titleId: string;
  onClose: () => void;
  children: React.ReactNode;
}

function normalizeIntakeFieldErrors(
  errors?: Record<string, string>
): IntakeFieldErrors {
  const normalized: IntakeFieldErrors = {};
  if (!errors) return normalized;

  for (const field of INTAKE_FIELD_NAMES) {
    if (errors[field]) normalized[field] = errors[field];
  }

  return normalized;
}

function getFailureCopy(failure: IntakeFailureState): {
  title: string;
  message: string;
} {
  switch (failure.code) {
    case 'validation':
      return {
        title: 'Check the form',
        message: 'Some details need correction. Review the highlighted fields and try again.',
      };
    case 'unauthorized':
      return {
        title: 'Access denied',
        message:
          'You do not have front-desk permission to generate student numbers. Contact an Administrator if you need access.',
      };
    case 'session_expired':
      return {
        title: 'Session expired',
        message: 'Your session has expired. Sign in again to continue.',
      };
    case 'rate_limited':
      return {
        title: 'Please wait',
        message:
          failure.message ||
          `Too many attempts. Please wait ${failure.retryAfterSeconds ?? 60} seconds and try again.`,
      };
    case 'conflict':
      return {
        title: 'Conflicting record',
        message:
          'A conflicting record prevented the student number from being issued. No student number was generated. Check the intake directory and try again.',
      };
    case 'temporary':
      return {
        title: 'Service temporarily unavailable',
        message:
          'The student number service is temporarily unavailable. Your details have been kept. Please try again.',
      };
    case 'network':
      return {
        title: 'Connection problem',
        message:
          'We could not reach the server. Check your connection and try again. Your details have been kept.',
      };
    case 'unexpected':
    default:
      return {
        title: 'Student number not generated',
        message:
          'An unexpected error occurred. Your details have been kept. Please try again.',
      };
  }
}

function fallbackCopyToClipboard(text: string): void {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-1000px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();

  const copied = document.execCommand('copy');
  document.body.removeChild(textarea);

  if (!copied) {
    throw new Error('Copy failed.');
  }
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;

  return (
    <span
      id={id}
      role="alert"
      aria-live="polite"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        color: 'var(--color-roles-error)',
        fontFamily: 'var(--typography-body-small-fontfamily)',
        fontSize: 'var(--typography-body-small-fontsize)',
        marginTop: '4px',
      }}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ flexShrink: 0 }}
      >
        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
      <span>{message}</span>
    </span>
  );
}

function IntakeModal({
  open,
  variant,
  titleId,
  onClose,
  children,
}: IntakeModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      const target = dialogRef.current?.querySelector<HTMLElement>(
        '[data-modal-autofocus]'
      );
      target?.focus();
    }, 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab' || !dialogRef.current) return;

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );

      if (focusable.length === 0) {
        event.preventDefault();
        dialogRef.current.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const accent =
    variant === 'success' ? 'var(--color-roles-primary)' : 'var(--color-roles-error)';

  return (
    <div
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCloseRef.current();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        zIndex: 2000,
        overflowY: 'auto',
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          borderRadius: '12px',
          border: '1px solid var(--color-roles-outline-variant)',
          borderTop: `4px solid ${accent}`,
          padding: '24px',
          maxWidth: '520px',
          width: '100%',
          maxHeight: 'calc(100dvh - 32px)',
          overflowY: 'auto',
          boxShadow: '0 16px 48px rgba(0, 0, 0, 0.24)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function StudentsManager({
  initialStudents,
  staffRole,
  staffList = [],
  availableClasses = [],
  availableSessions = [],
}: Props) {
  const [activeTab, setActiveTab] = useState<'register' | 'directory' | 'permissions'>('register');
  const [students, setStudents] = useState<IntendingStudentRecord[]>(initialStudents);
  const [staffAccounts, setStaffAccounts] = useState<StaffSummary[]>(staffList);
  const [staffSearch, setStaffSearch] = useState('');
  const [staffPage, setStaffPage] = useState(1);

  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const submittingRef = useRef(false);
  const submissionIdRef = useRef<string | null>(null);

  // Registration Form State
  const currentYear = new Date().getFullYear();
  const calculatedDefaultSession = `${currentYear}/${currentYear + 1}`;
  const defaultSessionYear = availableSessions.includes(calculatedDefaultSession)
    ? calculatedDefaultSession
    : (availableSessions[0] || calculatedDefaultSession);

  const [formData, setFormData] = useState({
    name: '',
    intendedClass: availableClasses.length === 1 ? availableClasses[0] : '',
    sessionYear: availableSessions.includes(calculatedDefaultSession)
      ? calculatedDefaultSession
      : (availableSessions[0] || defaultSessionYear),
    guardianName: '',
    guardianPhone: '',
    guardianEmail: '',
    notes: '',
  });

  const [fieldErrors, setFieldErrors] = useState<IntakeFieldErrors>({});
  const [focusedField, setFocusedField] = useState<IntakeFieldName | null>(null);
  const [lastRegistered, setLastRegistered] = useState<IntendingStudentRecord | null>(null);
  const [selectedDirectoryStudent, setSelectedDirectoryStudent] =
    useState<IntendingStudentRecord | null>(null);
  const [editingDirectoryStudent, setEditingDirectoryStudent] =
    useState<IntendingStudentRecord | null>(null);
  const [editFormData, setEditFormData] = useState({
    name: '',
    intendedClass: '',
    sessionYear: '',
    guardianName: '',
    guardianPhone: '',
    guardianEmail: '',
    notes: '',
  });
  const [editFieldErrors, setEditFieldErrors] = useState<IntakeFieldErrors>({});
  const [editError, setEditError] = useState<string | null>(null);
  const [prefilledParentLabel, setPrefilledParentLabel] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const [failureModal, setFailureModal] = useState<IntakeFailureState | null>(null);
  const submitButtonRef = useRef<HTMLButtonElement | null>(null);

  // Search State
  const [searchQuery, setSearchQuery] = useState('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const normalizedValue = name === 'guardianEmail' ? value.toLowerCase() : value;
    setFormData((prev) => ({ ...prev, [name]: normalizedValue }));

    if (INTAKE_FIELD_NAMES.includes(name as IntakeFieldName)) {
      const field = name as IntakeFieldName;
      if (fieldErrors[field]) {
        const error = validateIntakeField(field, normalizedValue, {
          availableClasses,
          availableSessions,
        });
        setFieldErrors((prev) => {
          if (error) {
            return { ...prev, [field]: error };
          }
          const next = { ...prev };
          delete next[field];
          return next;
        });
      }
    }

    setFailureModal((prev) => (prev?.code === 'validation' ? null : prev));
  };

  const handleInputBlur = (field: IntakeFieldName) => {
    setFocusedField(null);
    const error = validateIntakeField(field, formData[field], {
      availableClasses,
      availableSessions,
    });
    setFieldErrors((prev) => {
      if (error) {
        return { ...prev, [field]: error };
      }
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleInputFocus = (field: IntakeFieldName) => {
    setFocusedField(field);
  };

  const focusFirstInvalidField = (errors: IntakeFieldErrors) => {
    const field = firstIntakeErrorField(errors);
    if (!field) return;

    window.setTimeout(() => {
      document.getElementById(field)?.focus();
    }, 0);
  };

  const closeFailureModal = () => {
    const code = failureModal?.code;
    const errors = fieldErrors;
    setFailureModal(null);

    if (code === 'validation') {
      focusFirstInvalidField(errors);
      return;
    }

    if (code === 'temporary' || code === 'network' || code === 'unexpected') {
      window.setTimeout(() => submitButtonRef.current?.focus(), 0);
    }
  };

  const closeSuccessModal = () => {
    setLastRegistered(null);
    setCopyStatus('idle');
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setFeedback(null);
    setCopyStatus('idle');

    const validationErrors = validateIntakeForm(formData, {
      availableClasses,
      availableSessions,
    });
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setFailureModal({ code: 'validation' });
      return;
    }

    setFieldErrors({});
    setFailureModal(null);
    submittingRef.current = true;
    if (!submissionIdRef.current) {
      submissionIdRef.current =
        typeof globalThis.crypto?.randomUUID === 'function'
          ? globalThis.crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }

    startTransition(async () => {
      try {
        const res = await registerIntendingStudentAction({
          submissionId: submissionIdRef.current ?? undefined,
          name: formData.name.trim(),
          intendedClass: formData.intendedClass.trim(),
          sessionYear: formData.sessionYear.trim(),
          guardianName: formData.guardianName.trim() || undefined,
          guardianPhone: formData.guardianPhone.trim() || undefined,
          guardianEmail: formData.guardianEmail.trim() || undefined,
          notes: formData.notes.trim() || undefined,
        });

        if (res.success && res.student) {
          submissionIdRef.current = null;
          setFeedback({
            type: 'success',
            text: `Student number generated successfully: ${res.student.studentNumber}`,
          });
          setLastRegistered(res.student);
          setStudents((prev) =>
            prev.some((student) => student.id === res.student!.id)
              ? prev
              : [res.student!, ...prev]
          );
          setFormData({
            name: '',
            intendedClass: availableClasses.length === 1 ? availableClasses[0] : '',
            sessionYear: availableSessions.includes(calculatedDefaultSession)
              ? calculatedDefaultSession
              : (availableSessions[0] || defaultSessionYear),
            guardianName: '',
            guardianPhone: '',
            guardianEmail: '',
            notes: '',
          });
        } else {
          const serverFieldErrors = normalizeIntakeFieldErrors(res.fieldErrors);
          if (Object.keys(serverFieldErrors).length > 0) {
            setFieldErrors(serverFieldErrors);
            setFailureModal({ code: 'validation' });
          } else {
            setFailureModal({
              code: res.errorCode ?? 'unexpected',
              message: res.error,
              retryAfterSeconds: res.retryAfterSeconds,
            });
          }
        }
      } catch {
        setFailureModal({ code: 'network' });
      } finally {
        submittingRef.current = false;
      }
    });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      try {
        const res = await searchIntendingStudentsAction(searchQuery);
        if (res.success && res.students) {
          setStudents(res.students);
        } else {
          setFeedback({ type: 'error', text: res.error || 'Failed to search intending students.' });
        }
      } catch {
        setFeedback({
          type: 'error',
          text: 'Search failed. Please try again.',
        });
      }
    });
  };

  const handleCopyNumber = async (num: string) => {
    setCopyStatus('idle');

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(num);
      } else {
        fallbackCopyToClipboard(num);
      }
      setCopyStatus('copied');
    } catch {
      try {
        fallbackCopyToClipboard(num);
        setCopyStatus('copied');
      } catch {
        setCopyStatus('error');
      }
    }
  };

  const handleAddAnotherWard = (source: IntendingStudentRecord) => {
    setFormData({
      name: '',
      intendedClass: availableClasses.length === 1 ? availableClasses[0] : '',
      sessionYear: availableSessions.includes(source.sessionYear)
        ? source.sessionYear
        : defaultSessionYear,
      guardianName: source.guardianName ?? '',
      guardianPhone: source.guardianPhone ?? '',
      guardianEmail: source.guardianEmail ?? '',
      notes: '',
    });
    setFieldErrors({});
    setFeedback(null);
    submissionIdRef.current = null;
    setPrefilledParentLabel(
      source.guardianName || source.guardianEmail || source.guardianPhone || source.studentNumber
    );
    setSelectedDirectoryStudent(null);
    setLastRegistered(null);
    setCopyStatus('idle');
    setActiveTab('register');
  };

  const openEditDirectoryStudent = (student: IntendingStudentRecord) => {
    setSelectedDirectoryStudent(null);
    setEditingDirectoryStudent(student);
    setEditFormData({
      name: student.name,
      intendedClass: student.intendedClass,
      sessionYear: student.sessionYear,
      guardianName: student.guardianName ?? '',
      guardianPhone: student.guardianPhone ?? '',
      guardianEmail: student.guardianEmail ?? '',
      notes: student.notes ?? '',
    });
    setEditFieldErrors({});
    setEditError(null);
  };

  const handleEditDirectorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDirectoryStudent) return;

    const clientErrors = validateIntakeForm(editFormData, {
      availableClasses,
      availableSessions,
    });
    if (Object.keys(clientErrors).length > 0) {
      setEditFieldErrors(clientErrors);
      setEditError('Please correct the highlighted fields and try again.');
      return;
    }

    setEditFieldErrors({});
    setEditError(null);
    const targetId = editingDirectoryStudent.id;

    startTransition(async () => {
      try {
        const res = await updateIntendingStudentAction(targetId, editFormData);
        if (res.success && res.student) {
          const updatedStudent = res.student;
          setStudents((prev) =>
            prev.map((item) => (item.id === targetId ? updatedStudent : item))
          );
          setEditingDirectoryStudent(null);
          setFeedback({
            type: 'success',
            text: `Updated intake record for ${updatedStudent.name} (${updatedStudent.studentNumber}).`,
          });
        } else {
          if (res.fieldErrors) {
            setEditFieldErrors(normalizeIntakeFieldErrors(res.fieldErrors));
          }
          setEditError(res.error || 'Unable to update intake record.');
        }
      } catch {
        setEditError('Unable to update intake record. Please try again.');
      }
    });
  };

  const handleClearPrefilledParent = () => {
    setFormData({
      name: '',
      intendedClass: availableClasses.length === 1 ? availableClasses[0] : '',
      sessionYear: defaultSessionYear,
      guardianName: '',
      guardianPhone: '',
      guardianEmail: '',
      notes: '',
    });
    setFieldErrors({});
    setPrefilledParentLabel(null);
  };

  const handleRevokeFrontDesk = (staffId: string) => {
    setFeedback(null);
    startTransition(async () => {
      try {
        const res = await toggleStaffFrontDeskAction(staffId, false);
        if (res.success && res.staff) {
          setStaffAccounts((prev) =>
            prev.map((s) => (s.id === staffId ? { ...s, isFrontDesk: false } : s))
          );
          setFeedback({
            type: 'success',
            text: `Front-desk permission revoked for ${res.staff.name}.`,
          });
        } else {
          setFeedback({ type: 'error', text: res.error || 'Failed to revoke permission.' });
        }
      } catch {
        setFeedback({
          type: 'error',
          text: 'Failed to revoke staff permission. Please try again.',
        });
      }
    });
  };

  const handleAssignRole = (account: StaffSummary, nextPermissionRole: StaffPermissionRole) => {
    if (nextPermissionRole === 'STAFF') return;
    setFeedback(null);
    const nextRole: 'STAFF' | 'ADMIN' = nextPermissionRole === 'ADMIN' ? 'ADMIN' : 'STAFF';
    const nextFrontDesk = nextPermissionRole === 'FRONT_DESK';

    startTransition(async () => {
      try {
        const res = await updateStaffAccountAccessAction({
          staffId: account.id,
          role: nextRole,
          isFrontDesk: nextFrontDesk,
        });
        if (res.success) {
          setStaffAccounts((prev) =>
            prev.map((s) =>
              s.id === account.id
                ? { ...s, role: nextRole, isFrontDesk: nextFrontDesk }
                : s
            )
          );
          setFeedback({
            type: 'success',
            text: `${account.name} updated to ${getStaffPermissionLabel(nextPermissionRole)}.`,
          });
        } else {
          setFeedback({ type: 'error', text: res.error || 'Failed to update staff role.' });
        }
      } catch {
        setFeedback({
          type: 'error',
          text: 'Failed to update staff role. Please try again.',
        });
      }
    });
  };

  const getFieldStyle = (field: IntakeFieldName): React.CSSProperties => {
    const hasError = Boolean(fieldErrors[field]);
    const isFocused = focusedField === field;

    return {
      width: '100%',
      padding: '10px 12px',
      borderRadius: '8px',
      border: hasError
        ? '0.8px solid var(--color-roles-error)'
        : isFocused
        ? '0.8px solid var(--color-roles-primary)'
        : '0.8px solid var(--color-roles-outline-color)',
      outline: isFocused
        ? hasError
          ? '2px solid var(--color-roles-error)'
          : '2px solid var(--color-roles-primary)'
        : 'none',
      outlineOffset: '2px',
      backgroundColor: 'var(--color-roles-surface)',
      color: 'var(--color-roles-on-surface)',
      fontSize: 'var(--typography-body-medium-fontsize)',
      boxSizing: 'border-box',
      transition: 'border-color 0.15s ease, outline-color 0.15s ease, box-shadow 0.15s ease',
    };
  };

  const fieldErrorId = (field: IntakeFieldName) => `intake-${field}-error`;
  const failureCopy = failureModal ? getFailureCopy(failureModal) : null;
  const failureActionLabel =
    failureModal?.code === 'validation'
      ? 'Review fields'
      : failureModal?.code === 'temporary' ||
          failureModal?.code === 'network' ||
          failureModal?.code === 'unexpected'
        ? 'Try again'
        : 'Close';

  return (
    <div className="sp-stu-manager" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <style>{`
        .sp-stu-mgr-m-only {
          display: none;
        }
        @media (max-width: 640px) {
          .sp-stu-manager {
            gap: 14px !important;
          }
          .sp-stu-mgr-d-only {
            display: none !important;
          }
          .sp-stu-mgr-m-only {
            display: inline !important;
          }
          .sp-stu-tabs {
            flex-wrap: wrap !important;
            gap: 6px !important;
          }
          .sp-stu-tab {
            padding: 7px 11px !important;
            font-size: 12.5px !important;
          }
          .sp-stu-form-card {
            padding: 16px 14px !important;
            gap: 14px !important;
          }
          .sp-stu-form-grid {
            grid-template-columns: 1fr !important;
            gap: 12px !important;
          }
          .sp-stu-submit-row {
            justify-content: flex-start !important;
          }
          .sp-stu-submit-btn {
            width: 100% !important;
            justify-content: center !important;
          }
          .sp-stu-dir-search-form {
            gap: 8px !important;
          }
          .sp-stu-dir-search-input {
            min-width: 0 !important;
            font-size: 13px !important;
            padding: 9px 12px !important;
          }
          .sp-stu-dir-search-btn {
            padding: 9px 14px !important;
            font-size: 13px !important;
            flex-shrink: 0 !important;
          }
          .sp-stu-dir-card {
            padding: 14px !important;
            gap: 8px !important;
          }
          .sp-stu-dir-num {
            font-size: 15px !important;
            padding: 3px 8px !important;
          }
          .sp-stu-dir-name {
            font-size: 14.5px !important;
          }
          .sp-stu-dir-meta {
            gap: 6px 14px !important;
            word-break: break-word !important;
          }
          .sp-stu-perm-card {
            padding: 14px !important;
            gap: 12px !important;
          }
          .sp-stu-perm-title {
            font-size: 15.5px !important;
          }
          .sp-stu-perm-subtitle {
            font-size: 12.5px !important;
            line-height: 1.4 !important;
          }
          .sp-stu-perm-search {
            max-width: none !important;
            width: 100% !important;
            min-width: 0 !important;
            box-sizing: border-box !important;
            font-size: 13px !important;
          }
          .sp-stu-perm-row {
            flex-direction: column !important;
            align-items: flex-start !important;
            padding: 12px !important;
            gap: 10px !important;
          }
          .sp-stu-perm-info {
            min-width: 0 !important;
            width: 100% !important;
            word-break: break-word !important;
          }
          .sp-stu-perm-btn {
            min-width: 132px !important;
            height: 32px !important;
            font-size: 12px !important;
          }
          .sp-stu-perm-pagination {
            gap: 8px !important;
            font-size: 12px !important;
          }
          .sp-stu-perm-page-btn {
            padding: 5px 10px !important;
            font-size: 11.5px !important;
          }
        }
      `}</style>
      {/* Feedback Banner */}
      {feedback && (
        <div
          role="alert"
          style={{
            padding: '12px 16px',
            borderRadius: '8px',
            backgroundColor:
              feedback.type === 'success'
                ? 'var(--color-roles-primary-container)'
                : 'var(--color-roles-error-container)',
            color:
              feedback.type === 'success'
                ? 'var(--color-roles-on-primary-container)'
                : 'var(--color-roles-on-error-container)',
            border: `1px solid ${
              feedback.type === 'success'
                ? 'var(--color-roles-primary)'
                : 'var(--color-roles-error)'
            }`,
            fontSize: 'var(--typography-body-medium-fontsize)',
            fontWeight: 500,
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <nav
        aria-label="Front-desk sections"
        className="sp-stu-tabs"
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid var(--color-roles-outline-variant)',
          paddingBottom: '8px',
        }}
      >
        <button
          type="button"
          className="sp-stu-tab"
          onClick={() => setActiveTab('register')}
          style={{
            padding: '8px 16px',
            borderRadius: '6px',
            border: 'none',
            fontFamily: 'var(--typography-label-large-fontfamily)',
            fontSize: 'var(--typography-label-large-fontsize)',
            fontWeight: 600,
            cursor: 'pointer',
            backgroundColor:
              activeTab === 'register'
                ? 'var(--color-roles-primary)'
                : 'transparent',
            color:
              activeTab === 'register'
                ? 'var(--color-roles-on-primary)'
                : 'var(--color-roles-on-surface-variant)',
            transition: 'background-color 0.2s',
          }}
        >
          <span className="sp-stu-mgr-d-only">Generate Student Number</span>
          <span className="sp-stu-mgr-m-only">Generate Number</span>
        </button>

        <button
          type="button"
          className="sp-stu-tab"
          onClick={() => setActiveTab('directory')}
          style={{
            padding: '8px 16px',
            borderRadius: '6px',
            border: 'none',
            fontFamily: 'var(--typography-label-large-fontfamily)',
            fontSize: 'var(--typography-label-large-fontsize)',
            fontWeight: 600,
            cursor: 'pointer',
            backgroundColor:
              activeTab === 'directory'
                ? 'var(--color-roles-primary)'
                : 'transparent',
            color:
              activeTab === 'directory'
                ? 'var(--color-roles-on-primary)'
                : 'var(--color-roles-on-surface-variant)',
            transition: 'background-color 0.2s',
          }}
        >
          <span className="sp-stu-mgr-d-only">Intake Directory ({students.length})</span>
          <span className="sp-stu-mgr-m-only">Directory ({students.length})</span>
        </button>

        {staffRole === 'admin' && (
          <button
            type="button"
            className="sp-stu-tab"
            onClick={() => setActiveTab('permissions')}
            style={{
              padding: '8px 16px',
              borderRadius: '6px',
              border: 'none',
              fontFamily: 'var(--typography-label-large-fontfamily)',
              fontSize: 'var(--typography-label-large-fontsize)',
              fontWeight: 600,
              cursor: 'pointer',
              backgroundColor:
                activeTab === 'permissions'
                  ? 'var(--color-roles-primary)'
                  : 'transparent',
              color:
                activeTab === 'permissions'
                  ? 'var(--color-roles-on-primary)'
                  : 'var(--color-roles-on-surface-variant)',
              transition: 'background-color 0.2s',
            }}
          >
            <span className="sp-stu-mgr-d-only">Staff Permissions</span>
            <span className="sp-stu-mgr-m-only">Permissions</span>
          </button>
        )}
      </nav>

      {/* Tab 1: New Registration */}
      {activeTab === 'register' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Intake Registration Form */}
          <form
            onSubmit={handleRegisterSubmit}
            noValidate
            aria-busy={isPending}
            className="sp-stu-form-card"
            style={{
              backgroundColor: 'var(--color-roles-surface-container)',
              borderRadius: '12px',
              padding: '24px',
              border: '1px solid var(--color-roles-outline-variant)',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: 'var(--typography-title-medium-fontsize)',
                  fontWeight: 700,
                  margin: '0 0 4px 0',
                }}
              >
                Generate Student Number
              </h2>
              <p
                style={{
                  fontSize: 'var(--typography-body-small-fontsize)',
                  color: 'var(--color-roles-on-surface-variant)',
                  margin: 0,
                }}
              >
                <span className="sp-stu-mgr-d-only">
                  Enter the applicant details. The system will atomically generate an official student identifier in format SP-YYYY-NNNN.
                </span>
                <span className="sp-stu-mgr-m-only">
                  Enter applicant details to generate a student number.
                </span>
              </p>
            </div>

            {prefilledParentLabel && (
              <div
                role="status"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(8, 126, 139, 0.08)',
                  border: '1px solid rgba(8, 126, 139, 0.25)',
                  fontSize: '12.5px',
                  color: 'var(--color-roles-on-surface)',
                }}
              >
                <span>
                  Adding another ward for parent/guardian{' '}
                  <strong>{prefilledParentLabel}</strong>. Parent details are pre-filled.
                </span>
                <button
                  type="button"
                  onClick={handleClearPrefilledParent}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--color-roles-primary)',
                    fontWeight: 700,
                    fontSize: '12px',
                    cursor: 'pointer',
                    padding: 0,
                    textDecoration: 'underline',
                  }}
                >
                  Clear parent details
                </button>
              </div>
            )}

            <div className="sp-stu-form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
              <div>
                <label
                  htmlFor="name"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: 'var(--typography-label-medium-fontsize)',
                    fontWeight: 600,
                    marginBottom: '6px',
                  }}
                >
                  <span>Student Full Name</span>
                  <span aria-hidden="true" style={{ color: 'var(--color-roles-error)', fontWeight: 700 }}>*</span>
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  placeholder="e.g. Adebayo Ibrahim"
                  value={formData.name}
                  onChange={handleInputChange}
                  onBlur={() => handleInputBlur('name')}
                  onFocus={() => handleInputFocus('name')}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? fieldErrorId('name') : undefined}
                  style={getFieldStyle('name')}
                />
                <FieldError id={fieldErrorId('name')} message={fieldErrors.name} />
              </div>

              <div>
                <label
                  htmlFor="intendedClass"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: 'var(--typography-label-medium-fontsize)',
                    fontWeight: 600,
                    marginBottom: '6px',
                  }}
                >
                  <span>Intended Class</span>
                  <span aria-hidden="true" style={{ color: 'var(--color-roles-error)', fontWeight: 700 }}>*</span>
                </label>
                <div style={{ position: 'relative', width: '100%' }}>
                  <select
                    id="intendedClass"
                    name="intendedClass"
                    required
                    disabled={availableClasses.length === 0}
                    value={formData.intendedClass}
                    onChange={handleInputChange}
                    onBlur={() => handleInputBlur('intendedClass')}
                    onFocus={() => handleInputFocus('intendedClass')}
                    aria-invalid={Boolean(fieldErrors.intendedClass)}
                    aria-describedby={
                      fieldErrors.intendedClass ? fieldErrorId('intendedClass') : undefined
                    }
                    style={{
                      ...getFieldStyle('intendedClass'),
                      appearance: 'none',
                      WebkitAppearance: 'none',
                      paddingRight: '38px',
                      cursor: availableClasses.length === 0 ? 'not-allowed' : 'pointer',
                      ...(availableClasses.length === 0 ? { opacity: 0.65 } : {}),
                    }}
                  >
                    {availableClasses.length === 0 ? (
                      <option value="">No classes configured</option>
                    ) : (
                      <>
                        <option value="">Select intended class...</option>
                        {availableClasses.map((cls) => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                  <svg
                    aria-hidden="true"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      position: 'absolute',
                      right: '14px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      pointerEvents: 'none',
                      color: 'var(--color-roles-on-surface-variant)',
                    }}
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </div>
                {availableClasses.length === 0 && (
                  <span
                    role="alert"
                    style={{
                      display: 'block',
                      color: 'var(--color-roles-error)',
                      fontFamily: 'var(--typography-body-small-fontfamily)',
                      fontSize: 'var(--typography-body-small-fontsize)',
                      marginTop: '4px',
                    }}
                  >
                    No school classes are currently configured or available. Please contact an Administrator.
                  </span>
                )}
                <FieldError
                  id={fieldErrorId('intendedClass')}
                  message={fieldErrors.intendedClass}
                />
              </div>

              <div>
                <label
                  htmlFor="sessionYear"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: 'var(--typography-label-medium-fontsize)',
                    fontWeight: 600,
                    marginBottom: '6px',
                  }}
                >
                  <span>Academic Session</span>
                  <span aria-hidden="true" style={{ color: 'var(--color-roles-error)', fontWeight: 700 }}>*</span>
                </label>
                <div style={{ position: 'relative', width: '100%' }}>
                  <select
                    id="sessionYear"
                    name="sessionYear"
                    required
                    disabled={availableSessions.length === 0}
                    value={formData.sessionYear}
                    onChange={handleInputChange}
                    onBlur={() => handleInputBlur('sessionYear')}
                    onFocus={() => handleInputFocus('sessionYear')}
                    aria-invalid={Boolean(fieldErrors.sessionYear)}
                    aria-describedby={
                      fieldErrors.sessionYear ? fieldErrorId('sessionYear') : undefined
                    }
                    style={{
                      ...getFieldStyle('sessionYear'),
                      appearance: 'none',
                      WebkitAppearance: 'none',
                      paddingRight: '38px',
                      cursor: availableSessions.length === 0 ? 'not-allowed' : 'pointer',
                      ...(availableSessions.length === 0 ? { opacity: 0.65 } : {}),
                    }}
                  >
                    {availableSessions.length === 0 ? (
                      <option value="">No academic sessions configured</option>
                    ) : (
                      <>
                        <option value="">Select academic session...</option>
                        {availableSessions.map((session) => (
                          <option key={session} value={session}>
                            {session}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                  <svg
                    aria-hidden="true"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      position: 'absolute',
                      right: '14px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      pointerEvents: 'none',
                      color: 'var(--color-roles-on-surface-variant)',
                    }}
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </div>
                {availableSessions.length === 0 && (
                  <span
                    role="alert"
                    style={{
                      display: 'block',
                      color: 'var(--color-roles-error)',
                      fontFamily: 'var(--typography-body-small-fontfamily)',
                      fontSize: 'var(--typography-body-small-fontsize)',
                      marginTop: '4px',
                    }}
                  >
                    No academic sessions are currently configured. Please contact an Administrator.
                  </span>
                )}
                <FieldError
                  id={fieldErrorId('sessionYear')}
                  message={fieldErrors.sessionYear}
                />
              </div>
            </div>

            <div className="sp-stu-form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
              <div>
                <label
                  htmlFor="guardianName"
                  style={{
                    display: 'block',
                    fontSize: 'var(--typography-label-medium-fontsize)',
                    fontWeight: 600,
                    marginBottom: '6px',
                  }}
                >
                  Parent/Guardian Full Name
                </label>
                <input
                  id="guardianName"
                  name="guardianName"
                  type="text"
                  placeholder="e.g. Mrs. Folashade Ibrahim"
                  value={formData.guardianName}
                  onChange={handleInputChange}
                  onBlur={() => handleInputBlur('guardianName')}
                  onFocus={() => handleInputFocus('guardianName')}
                  aria-invalid={Boolean(fieldErrors.guardianName)}
                  aria-describedby={
                    fieldErrors.guardianName ? fieldErrorId('guardianName') : undefined
                  }
                  style={getFieldStyle('guardianName')}
                />
                <FieldError
                  id={fieldErrorId('guardianName')}
                  message={fieldErrors.guardianName}
                />
              </div>

              <div>
                <label
                  htmlFor="guardianPhone"
                  style={{
                    display: 'block',
                    fontSize: 'var(--typography-label-medium-fontsize)',
                    fontWeight: 600,
                    marginBottom: '6px',
                  }}
                >
                  Guardian Phone Number
                </label>
                <input
                  id="guardianPhone"
                  name="guardianPhone"
                  type="tel"
                  placeholder="e.g. 08031234567"
                  value={formData.guardianPhone}
                  onChange={handleInputChange}
                  onBlur={() => handleInputBlur('guardianPhone')}
                  onFocus={() => handleInputFocus('guardianPhone')}
                  aria-invalid={Boolean(fieldErrors.guardianPhone)}
                  aria-describedby={
                    fieldErrors.guardianPhone ? fieldErrorId('guardianPhone') : undefined
                  }
                  style={getFieldStyle('guardianPhone')}
                />
                <FieldError
                  id={fieldErrorId('guardianPhone')}
                  message={fieldErrors.guardianPhone}
                />
              </div>

              <div>
                <label
                  htmlFor="guardianEmail"
                  style={{
                    display: 'block',
                    fontSize: 'var(--typography-label-medium-fontsize)',
                    fontWeight: 600,
                    marginBottom: '6px',
                  }}
                >
                  Guardian Email
                </label>
                <input
                  id="guardianEmail"
                  name="guardianEmail"
                  type="email"
                  placeholder="e.g. guardian@example.com"
                  value={formData.guardianEmail}
                  onChange={handleInputChange}
                  onBlur={() => handleInputBlur('guardianEmail')}
                  onFocus={() => handleInputFocus('guardianEmail')}
                  aria-invalid={Boolean(fieldErrors.guardianEmail)}
                  aria-describedby={
                    fieldErrors.guardianEmail ? fieldErrorId('guardianEmail') : undefined
                  }
                  style={getFieldStyle('guardianEmail')}
                />
                <FieldError
                  id={fieldErrorId('guardianEmail')}
                  message={fieldErrors.guardianEmail}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="notes"
                style={{
                  display: 'block',
                  fontSize: 'var(--typography-label-medium-fontsize)',
                  fontWeight: 600,
                  marginBottom: '6px',
                }}
              >
                Intake Notes (Optional)
              </label>
              <textarea
                id="notes"
                name="notes"
                rows={2}
                maxLength={500}
                placeholder="Special considerations, previous school, or entrance exam notes..."
                value={formData.notes}
                onChange={handleInputChange}
                onBlur={() => handleInputBlur('notes')}
                onFocus={() => handleInputFocus('notes')}
                aria-invalid={Boolean(fieldErrors.notes)}
                aria-describedby={fieldErrors.notes ? fieldErrorId('notes') : undefined}
                style={{ ...getFieldStyle('notes'), resize: 'vertical' }}
              />
              <FieldError id={fieldErrorId('notes')} message={fieldErrors.notes} />
            </div>

            <div className="sp-stu-submit-row" style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
              <button
                ref={submitButtonRef}
                type="submit"
                disabled={isPending}
                aria-busy={isPending}
                className="sp-stu-submit-btn"
                style={{
                  padding: '12px 24px',
                  backgroundColor: 'var(--color-roles-primary)',
                  color: 'var(--color-roles-on-primary)',
                  border: 'none',
                  borderRadius: '8px',
                  fontFamily: 'var(--typography-label-large-fontfamily)',
                  fontSize: 'var(--typography-label-large-fontsize)',
                  fontWeight: 700,
                  cursor: isPending ? 'not-allowed' : 'pointer',
                  opacity: isPending ? 0.6 : 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                {isPending ? 'Generating Student Number...' : 'Generate Student Number'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 2: Intake Directory */}
      {activeTab === 'directory' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Search Form */}
          <form
            onSubmit={handleSearch}
            className="sp-stu-dir-search-form"
            style={{
              display: 'flex',
              gap: '10px',
            }}
          >
            <input
              type="text"
              placeholder="Search by student number, name, class, or guardian phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="sp-stu-dir-search-input"
              style={{
                flex: 1,
                padding: '10px 14px',
                borderRadius: '8px',
                border: '0.8px solid var(--primitives-color-palettes-neutral-neutral60, #8e9293)',
                backgroundColor: 'var(--color-roles-surface)',
                color: 'var(--color-roles-on-surface)',
                fontSize: 'var(--typography-body-medium-fontsize)',
              }}
            />
            <button
              type="submit"
              disabled={isPending}
              className="sp-stu-dir-search-btn"
              style={{
                padding: '10px 20px',
                backgroundColor: 'var(--color-roles-primary)',
                color: 'var(--color-roles-on-primary)',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Search
            </button>
          </form>

          {/* Results List */}
          {students.length === 0 ? (
            <div
              style={{
                padding: '32px',
                textAlign: 'center',
                backgroundColor: 'var(--color-roles-surface-container)',
                borderRadius: '8px',
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              No intending students found matching your criteria.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {(() => {
                type ParentGroup = {
                  key: string;
                  guardianName: string | null;
                  guardianPhone: string | null;
                  guardianEmail: string | null;
                  wards: IntendingStudentRecord[];
                };
                const groups: ParentGroup[] = [];
                const groupMap = new Map<string, ParentGroup>();

                for (const student of students) {
                  const emailKey = student.guardianEmail?.trim().toLowerCase();
                  const phoneKey = student.guardianPhone?.trim().replace(/\s+/g, '');
                  const nameKey = student.guardianName?.trim().toLowerCase();
                  const groupKey = emailKey
                    ? `email:${emailKey}`
                    : phoneKey
                    ? `phone:${phoneKey}`
                    : nameKey
                    ? `name:${nameKey}`
                    : `individual:${student.id}`;

                  let group = groupMap.get(groupKey);
                  if (!group) {
                    group = {
                      key: groupKey,
                      guardianName: student.guardianName || null,
                      guardianPhone: student.guardianPhone || null,
                      guardianEmail: student.guardianEmail || null,
                      wards: [],
                    };
                    groupMap.set(groupKey, group);
                    groups.push(group);
                  } else {
                    if (!group.guardianName && student.guardianName) {
                      group.guardianName = student.guardianName;
                    }
                    if (!group.guardianPhone && student.guardianPhone) {
                      group.guardianPhone = student.guardianPhone;
                    }
                    if (!group.guardianEmail && student.guardianEmail) {
                      group.guardianEmail = student.guardianEmail;
                    }
                  }
                  group.wards.push(student);
                }

                return groups.map((group) => (
                  <div
                    key={group.key}
                    className="sp-stu-dir-card"
                    style={{
                      backgroundColor: 'var(--color-roles-surface-container)',
                      border: '1px solid var(--color-roles-outline-variant)',
                      borderRadius: '10px',
                      padding: '16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    {/* Parent / Guardian Header */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        flexWrap: 'wrap',
                        gap: '8px',
                        paddingBottom: '10px',
                        borderBottom: '1px solid var(--color-roles-outline-variant)',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '15.5px', color: 'var(--color-roles-on-surface)' }}>
                            {group.guardianName || 'No Guardian Listed'}
                          </strong>
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '999px',
                              backgroundColor: 'rgba(8, 126, 139, 0.1)',
                              color: 'var(--color-roles-primary)',
                            }}
                          >
                            {group.wards.length} ward{group.wards.length === 1 ? '' : 's'}
                          </span>
                        </div>
                        {(group.guardianPhone || group.guardianEmail) && (
                          <div
                            className="sp-stu-dir-meta"
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              gap: '4px 14px',
                              fontSize: '12.5px',
                              color: 'var(--color-roles-on-surface-variant)',
                              marginTop: '3px',
                            }}
                          >
                            {group.guardianPhone && <span>{group.guardianPhone}</span>}
                            {group.guardianEmail && <span>{group.guardianEmail}</span>}
                          </div>
                        )}
                      </div>

                      {(group.guardianName || group.guardianPhone || group.guardianEmail) && (
                        <button
                          type="button"
                          onClick={() => handleAddAnotherWard(group.wards[0])}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: '1px solid var(--color-roles-primary)',
                            backgroundColor: 'transparent',
                            color: 'var(--color-roles-primary)',
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          + Add Ward
                        </button>
                      )}
                    </div>

                    {/* Wards under this Parent */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {group.wards.map((student) => (
                        <div
                          key={student.id}
                          role="button"
                          tabIndex={0}
                          aria-label={`View intake details for ${student.name} (${student.studentNumber})`}
                          onClick={() => {
                            setCopyStatus('idle');
                            setSelectedDirectoryStudent(student);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setCopyStatus('idle');
                              setSelectedDirectoryStudent(student);
                            }
                          }}
                          style={{
                            backgroundColor: 'var(--color-roles-surface)',
                            border: '1px solid var(--color-roles-outline-variant)',
                            borderRadius: '8px',
                            padding: '12px 14px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            cursor: 'pointer',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: '8px',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                              <span
                                className="sp-stu-dir-num"
                                style={{
                                  fontFamily: 'monospace',
                                  fontSize: '15px',
                                  fontWeight: 700,
                                  color: 'var(--color-roles-primary)',
                                  backgroundColor: 'var(--color-roles-surface-container)',
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  border: '1px solid var(--color-roles-outline-variant)',
                                }}
                              >
                                {student.studentNumber}
                              </span>
                              <strong className="sp-stu-dir-name" style={{ fontSize: '15px' }}>
                                {student.name}
                              </strong>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <span
                                style={{
                                  fontSize: 'var(--typography-label-small-fontsize)',
                                  backgroundColor: 'var(--color-roles-surface-container-highest)',
                                  color: 'var(--color-roles-on-surface-variant)',
                                  padding: '3px 8px',
                                  borderRadius: '4px',
                                }}
                              >
                                Class: {student.intendedClass}
                              </span>
                              <span
                                style={{
                                  fontSize: 'var(--typography-label-small-fontsize)',
                                  backgroundColor: 'var(--color-roles-surface-container-highest)',
                                  color: 'var(--color-roles-on-surface-variant)',
                                  padding: '3px 8px',
                                  borderRadius: '4px',
                                }}
                              >
                                Session: {student.sessionYear}
                              </span>
                            </div>
                          </div>

                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: '8px',
                              fontSize: '12px',
                              color: 'var(--color-roles-on-surface-variant)',
                            }}
                          >
                            <span>
                              Registered:{' '}
                              <strong>{new Date(student.createdAt).toLocaleDateString()}</strong>
                              {student.registeredByName && ` by ${student.registeredByName}`}
                            </span>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                              {staffRole === 'admin' && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openEditDirectoryStudent(student);
                                  }}
                                  style={{
                                    padding: '4px 10px',
                                    borderRadius: '6px',
                                    border: '1px solid var(--color-roles-outline-color)',
                                    backgroundColor: 'var(--color-roles-surface-container)',
                                    color: 'var(--color-roles-on-surface)',
                                    fontSize: '12px',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                  }}
                                >
                                  Edit
                                </button>
                              )}
                              <span style={{ fontWeight: 600, color: 'var(--color-roles-primary)' }}>
                                View details &rarr;
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ));
              })()}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Staff Permissions (Admin Only) */}
      {activeTab === 'permissions' && staffRole === 'admin' && (
        <div
          className="sp-stu-perm-card"
          style={{
            backgroundColor: 'var(--color-roles-surface-container)',
            borderRadius: '12px',
            padding: '24px',
            border: '1px solid var(--color-roles-outline-variant)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div>
            <h2
              className="sp-stu-perm-title"
              style={{
                fontSize: 'var(--typography-title-medium-fontsize)',
                fontWeight: 700,
                margin: '0 0 4px 0',
              }}
            >
              <span className="sp-stu-mgr-d-only">Role Administration</span>
              <span className="sp-stu-mgr-m-only">Role Administration</span>
            </h2>
            <p
              className="sp-stu-perm-subtitle"
              style={{
                fontSize: 'var(--typography-body-small-fontsize)',
                color: 'var(--color-roles-on-surface-variant)',
                margin: 0,
              }}
            >
              <span className="sp-stu-mgr-d-only">
                Teaching staff have standard classroom access by default. Assign Front Desk or Admin roles, or revoke elevated access below.
              </span>
              <span className="sp-stu-mgr-m-only">
                Assign Front Desk or Admin roles, or revoke access.
              </span>
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <input
              type="search"
              value={staffSearch}
              onChange={(e) => {
                setStaffSearch(e.target.value);
                setStaffPage(1);
              }}
              placeholder="Search staff by name, email, or role..."
              aria-label="Search staff permissions"
              className="sp-stu-perm-search"
              style={{
                flex: '1 1 240px',
                maxWidth: '340px',
                height: '38px',
                padding: '0 12px',
                borderRadius: '8px',
                border: '1px solid var(--color-roles-outline-color)',
                backgroundColor: 'var(--color-roles-surface)',
                color: 'var(--color-roles-on-surface)',
                fontSize: '13px',
              }}
            />
          </div>

          {(() => {
            const STAFF_PAGE_SIZE = 6;
            const q = staffSearch.trim().toLowerCase();
            const filteredStaff = q
              ? staffAccounts.filter(
                  (a) =>
                    a.name.toLowerCase().includes(q) ||
                    a.email.toLowerCase().includes(q) ||
                    a.role.toLowerCase().includes(q)
                )
              : staffAccounts;
            const totalStaffPages = Math.max(1, Math.ceil(filteredStaff.length / STAFF_PAGE_SIZE));
            const currentStaffPage = Math.min(staffPage, totalStaffPages);
            const staffStart = (currentStaffPage - 1) * STAFF_PAGE_SIZE;
            const pagedStaff = filteredStaff.slice(staffStart, staffStart + STAFF_PAGE_SIZE);

            return (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {pagedStaff.length === 0 ? (
                    <div
                      style={{
                        padding: '24px 16px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--color-roles-surface)',
                        border: '1px solid var(--color-roles-outline-variant)',
                        textAlign: 'center',
                        fontSize: '13px',
                        color: 'var(--color-roles-on-surface-variant)',
                      }}
                    >
                      No staff accounts match your search.
                    </div>
                  ) : (
                    pagedStaff.map((account) => {
                      const roleLabel =
                        account.role === 'ADMIN'
                          ? 'ADMIN'
                          : account.isFrontDesk
                            ? 'Front Desk'
                            : 'STAFF';
                      return (
                        <div
                          key={account.id}
                          className="sp-stu-perm-row"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '12px 16px',
                            borderRadius: '8px',
                            backgroundColor: 'var(--color-roles-surface)',
                            border: '1px solid var(--color-roles-outline-variant)',
                          }}
                        >
                          <div className="sp-stu-perm-info">
                            <div style={{ fontWeight: 600 }}>{account.name}</div>
                            <div
                              style={{
                                fontSize: 'var(--typography-body-small-fontsize)',
                                color: 'var(--color-roles-on-surface-variant)',
                              }}
                            >
                              {account.email} &bull; Role: <strong>{roleLabel}</strong>
                            </div>
                          </div>

                          <div>
                            {account.role === 'ADMIN' ? (
                              <span
                                style={{
                                  fontSize: 'var(--typography-label-small-fontsize)',
                                  color: 'var(--color-roles-primary)',
                                  backgroundColor: 'var(--color-roles-primary-container)',
                                  padding: '4px 8px',
                                  borderRadius: '4px',
                                  fontWeight: 600,
                                }}
                              >
                                Admin (Implicit Access)
                              </span>
                            ) : account.isFrontDesk ? (
                              <button
                                type="button"
                                disabled={isPending}
                                className="sp-stu-perm-btn"
                                onClick={() => handleRevokeFrontDesk(account.id)}
                                style={{
                                  width: '150px',
                                  height: '34px',
                                  padding: '0 14px',
                                  boxSizing: 'border-box',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  borderRadius: '6px',
                                  border: 'none',
                                  fontSize: 'var(--typography-label-medium-fontsize)',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  whiteSpace: 'nowrap',
                                  backgroundColor: 'var(--color-roles-error-container)',
                                  color: 'var(--color-roles-on-error-container)',
                                }}
                              >
                                Revoke Access
                              </button>
                            ) : (
                              <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                                <select
                                  aria-label={`Assign role for ${account.name}`}
                                  className="sp-stu-perm-btn"
                                  disabled={isPending}
                                  value="STAFF"
                                  onChange={(event) =>
                                    handleAssignRole(account, event.target.value as StaffPermissionRole)
                                  }
                                  style={{
                                    appearance: 'none',
                                    WebkitAppearance: 'none',
                                    width: '150px',
                                    height: '34px',
                                    padding: '0 32px 0 12px',
                                    boxSizing: 'border-box',
                                    borderRadius: '6px',
                                    border: '1px solid var(--color-roles-outline-color)',
                                    backgroundColor: 'var(--color-roles-primary)',
                                    color: 'var(--color-roles-on-primary)',
                                    fontSize: '12.5px',
                                    fontWeight: 600,
                                    cursor: isPending ? 'wait' : 'pointer',
                                  }}
                                >
                                  <option value="STAFF" style={{ color: '#0f172a', backgroundColor: '#ffffff' }}>
                                    Staff
                                  </option>
                                  <option value="FRONT_DESK" style={{ color: '#0f172a', backgroundColor: '#ffffff' }}>
                                    Front Desk
                                  </option>
                                  <option value="ADMIN" style={{ color: '#0f172a', backgroundColor: '#ffffff' }}>
                                    Admin
                                  </option>
                                </select>
                                <svg
                                  width="14"
                                  height="14"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="var(--color-roles-on-primary)"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  aria-hidden="true"
                                  style={{
                                    position: 'absolute',
                                    right: '11px',
                                    pointerEvents: 'none',
                                  }}
                                >
                                  <polyline points="6 9 12 15 18 9" />
                                </svg>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {filteredStaff.length > STAFF_PAGE_SIZE && (
                  <div
                    className="sp-stu-perm-pagination"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px',
                      fontSize: '12.5px',
                      color: 'var(--color-roles-on-surface-variant)',
                    }}
                  >
                    <span>
                      Showing {staffStart + 1}&ndash;
                      {Math.min(staffStart + STAFF_PAGE_SIZE, filteredStaff.length)} of{' '}
                      {filteredStaff.length}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        type="button"
                        disabled={currentStaffPage <= 1}
                        className="sp-stu-perm-page-btn"
                        onClick={() => setStaffPage((p) => Math.max(1, p - 1))}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          border: '1px solid var(--color-roles-outline-color)',
                          backgroundColor: 'var(--color-roles-surface)',
                          color: 'var(--color-roles-on-surface)',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: currentStaffPage <= 1 ? 'not-allowed' : 'pointer',
                          opacity: currentStaffPage <= 1 ? 0.5 : 1,
                        }}
                      >
                        Previous
                      </button>
                      <span style={{ fontWeight: 600 }}>
                        Page {currentStaffPage} of {totalStaffPages}
                      </span>
                      <button
                        type="button"
                        disabled={currentStaffPage >= totalStaffPages}
                        className="sp-stu-perm-page-btn"
                        onClick={() => setStaffPage((p) => Math.min(totalStaffPages, p + 1))}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          border: '1px solid var(--color-roles-outline-color)',
                          backgroundColor: 'var(--color-roles-surface)',
                          color: 'var(--color-roles-on-surface)',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: currentStaffPage >= totalStaffPages ? 'not-allowed' : 'pointer',
                          opacity: currentStaffPage >= totalStaffPages ? 0.5 : 1,
                        }}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}

      {lastRegistered && (
        <IntakeModal
          open
          variant="success"
          titleId="intake-success-title"
          onClose={closeSuccessModal}
        >
          <div>
            <p
              style={{
                margin: '0 0 4px 0',
                fontSize: 'var(--typography-label-small-fontsize)',
                fontWeight: 700,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                color: 'var(--color-roles-primary)',
              }}
            >
              Intake confirmation
            </p>
            <h2
              id="intake-success-title"
              data-modal-autofocus
              tabIndex={-1}
              style={{
                margin: 0,
                fontSize: 'var(--typography-headline-small-fontsize)',
                color: 'var(--color-roles-on-surface)',
              }}
            >
              Student number generated
            </h2>
            <p
              style={{
                margin: '8px 0 0 0',
                fontSize: 'var(--typography-body-medium-fontsize)',
                color: 'var(--color-roles-on-surface-variant)',
                lineHeight: 1.5,
              }}
            >
              Copy the official student number before closing this window.
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
              backgroundColor: 'var(--color-roles-surface-container)',
              border: '1px solid var(--color-roles-outline-variant)',
              borderRadius: '10px',
              padding: '16px',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 'var(--typography-label-medium-fontsize)',
                  color: 'var(--color-roles-on-surface-variant)',
                  marginBottom: '4px',
                }}
              >
                Official student identifier
              </div>
              <div
                style={{
                  fontFamily: 'monospace',
                  fontSize: '28px',
                  fontWeight: 800,
                  color: 'var(--color-roles-primary)',
                  letterSpacing: '1px',
                  wordBreak: 'break-word',
                }}
              >
                {lastRegistered.studentNumber}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleCopyNumber(lastRegistered.studentNumber)}
              style={{
                padding: '10px 16px',
                backgroundColor:
                  copyStatus === 'copied'
                    ? 'var(--color-roles-secondary)'
                    : 'var(--color-roles-primary)',
                color: 'var(--color-roles-on-primary)',
                border: 'none',
                borderRadius: '8px',
                fontFamily: 'var(--typography-label-large-fontfamily)',
                fontSize: 'var(--typography-label-large-fontsize)',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {copyStatus === 'copied' ? 'Copied' : 'Copy number'}
            </button>
          </div>

          {copyStatus === 'copied' && (
            <p
              role="status"
              aria-live="polite"
              style={{
                margin: 0,
                fontSize: 'var(--typography-body-small-fontsize)',
                color: 'var(--color-roles-primary)',
              }}
            >
              Copied to clipboard.
            </p>
          )}
          {copyStatus === 'error' && (
            <p
              role="alert"
              style={{
                margin: 0,
                fontSize: 'var(--typography-body-small-fontsize)',
                color: 'var(--color-roles-error)',
              }}
            >
              Copy failed. Select the number and copy it manually.
            </p>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '12px',
              fontSize: 'var(--typography-body-medium-fontsize)',
            }}
          >
            <div>
              <span style={{ color: 'var(--color-roles-on-surface-variant)' }}>Student: </span>
              <strong>{lastRegistered.name}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--color-roles-on-surface-variant)' }}>Class: </span>
              <strong>{lastRegistered.intendedClass}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--color-roles-on-surface-variant)' }}>Session: </span>
              <strong>{lastRegistered.sessionYear}</strong>
            </div>
            {lastRegistered.guardianName && (
              <div>
                <span style={{ color: 'var(--color-roles-on-surface-variant)' }}>Guardian: </span>
                <strong>{lastRegistered.guardianName}</strong>
              </div>
            )}
            {lastRegistered.guardianPhone && (
              <div>
                <span style={{ color: 'var(--color-roles-on-surface-variant)' }}>Phone: </span>
                <strong>{lastRegistered.guardianPhone}</strong>
              </div>
            )}
          </div>

          <p
            style={{
              margin: 0,
              fontSize: 'var(--typography-body-small-fontsize)',
              color: 'var(--color-roles-on-surface-variant)',
            }}
          >
            This intake record is isolated from active attendance and fee records.
          </p>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => handleAddAnotherWard(lastRegistered)}
              style={{
                padding: '10px 16px',
                backgroundColor: 'transparent',
                color: 'var(--color-roles-primary)',
                border: '1px solid var(--color-roles-primary)',
                borderRadius: '8px',
                fontFamily: 'var(--typography-label-large-fontfamily)',
                fontSize: 'var(--typography-label-large-fontsize)',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              + Add Another Ward
            </button>
            <button
              type="button"
              onClick={closeSuccessModal}
              style={{
                padding: '10px 20px',
                backgroundColor: 'var(--color-roles-primary)',
                color: 'var(--color-roles-on-primary)',
                border: 'none',
                borderRadius: '8px',
                fontFamily: 'var(--typography-label-large-fontfamily)',
                fontSize: 'var(--typography-label-large-fontsize)',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Done
            </button>
          </div>
        </IntakeModal>
      )}

      {selectedDirectoryStudent && (
        <IntakeModal
          open
          variant="success"
          titleId="intake-directory-detail-title"
          onClose={() => setSelectedDirectoryStudent(null)}
        >
          <div>
            <p
              style={{
                margin: '0 0 4px 0',
                fontSize: 'var(--typography-label-small-fontsize)',
                fontWeight: 700,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                color: 'var(--color-roles-primary)',
              }}
            >
              Intake Record Details
            </p>
            <h2
              id="intake-directory-detail-title"
              data-modal-autofocus
              tabIndex={-1}
              style={{
                margin: 0,
                fontSize: 'var(--typography-headline-small-fontsize)',
                color: 'var(--color-roles-on-surface)',
              }}
            >
              {selectedDirectoryStudent.name}
            </h2>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
              backgroundColor: 'var(--color-roles-surface-container)',
              border: '1px solid var(--color-roles-outline-variant)',
              borderRadius: '10px',
              padding: '14px 16px',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 'var(--typography-label-medium-fontsize)',
                  color: 'var(--color-roles-on-surface-variant)',
                  marginBottom: '4px',
                }}
              >
                Student Number
              </div>
              <div
                style={{
                  fontFamily: 'monospace',
                  fontSize: '24px',
                  fontWeight: 800,
                  color: 'var(--color-roles-primary)',
                  letterSpacing: '1px',
                }}
              >
                {selectedDirectoryStudent.studentNumber}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleCopyNumber(selectedDirectoryStudent.studentNumber)}
              style={{
                padding: '9px 14px',
                backgroundColor:
                  copyStatus === 'copied'
                    ? 'var(--color-roles-secondary)'
                    : 'var(--color-roles-primary)',
                color: 'var(--color-roles-on-primary)',
                border: 'none',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {copyStatus === 'copied' ? 'Copied' : 'Copy number'}
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '12px',
              fontSize: '13.5px',
            }}
          >
            <div>
              <div style={{ fontSize: '11.5px', color: 'var(--color-roles-on-surface-variant)' }}>
                Intended Class
              </div>
              <strong>{selectedDirectoryStudent.intendedClass}</strong>
            </div>
            <div>
              <div style={{ fontSize: '11.5px', color: 'var(--color-roles-on-surface-variant)' }}>
                Academic Session
              </div>
              <strong>{selectedDirectoryStudent.sessionYear}</strong>
            </div>
            <div>
              <div style={{ fontSize: '11.5px', color: 'var(--color-roles-on-surface-variant)' }}>
                Guardian Full Name
              </div>
              <strong>{selectedDirectoryStudent.guardianName || 'Not provided'}</strong>
            </div>
            <div>
              <div style={{ fontSize: '11.5px', color: 'var(--color-roles-on-surface-variant)' }}>
                Guardian Phone
              </div>
              <strong>{selectedDirectoryStudent.guardianPhone || 'Not provided'}</strong>
            </div>
            <div style={{ wordBreak: 'break-word' }}>
              <div style={{ fontSize: '11.5px', color: 'var(--color-roles-on-surface-variant)' }}>
                Guardian Email
              </div>
              <strong>{selectedDirectoryStudent.guardianEmail || 'Not provided'}</strong>
            </div>
            <div>
              <div style={{ fontSize: '11.5px', color: 'var(--color-roles-on-surface-variant)' }}>
                Registered
              </div>
              <strong>
                {new Date(selectedDirectoryStudent.createdAt).toLocaleString()}
                {selectedDirectoryStudent.registeredByName
                  ? ` by ${selectedDirectoryStudent.registeredByName}`
                  : ''}
              </strong>
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--color-roles-surface-container)',
              border: '1px solid var(--color-roles-outline-variant)',
              borderRadius: '8px',
              padding: '10px 12px',
              fontSize: '13px',
            }}
          >
            <div style={{ fontSize: '11.5px', color: 'var(--color-roles-on-surface-variant)', marginBottom: '2px' }}>
              Notes
            </div>
            <div>{selectedDirectoryStudent.notes || 'None'}</div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
            {staffRole === 'admin' && (
              <button
                type="button"
                onClick={() => openEditDirectoryStudent(selectedDirectoryStudent)}
                style={{
                  padding: '10px 16px',
                  backgroundColor: 'transparent',
                  color: 'var(--color-roles-on-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Edit
              </button>
            )}
            <button
              type="button"
              onClick={() => handleAddAnotherWard(selectedDirectoryStudent)}
              style={{
                padding: '10px 16px',
                backgroundColor: 'var(--color-roles-primary)',
                color: 'var(--color-roles-on-primary)',
                border: 'none',
                borderRadius: '8px',
                fontSize: '13.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              + Add Another Ward
            </button>
            <button
              type="button"
              onClick={() => setSelectedDirectoryStudent(null)}
              style={{
                padding: '10px 18px',
                backgroundColor: 'transparent',
                color: 'var(--color-roles-on-surface)',
                border: '1px solid var(--color-roles-outline-color)',
                borderRadius: '8px',
                fontSize: '13.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Close
            </button>
          </div>
        </IntakeModal>
      )}

      {editingDirectoryStudent && (
        <IntakeModal
          open
          variant="success"
          titleId="intake-directory-edit-title"
          onClose={() => setEditingDirectoryStudent(null)}
        >
          <div>
            <p
              style={{
                margin: '0 0 4px 0',
                fontSize: 'var(--typography-label-small-fontsize)',
                fontWeight: 700,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                color: 'var(--color-roles-primary)',
              }}
            >
              Edit Intake Record
            </p>
            <h2
              id="intake-directory-edit-title"
              data-modal-autofocus
              tabIndex={-1}
              style={{
                margin: 0,
                fontSize: 'var(--typography-headline-small-fontsize)',
                color: 'var(--color-roles-on-surface)',
              }}
            >
              {editingDirectoryStudent.studentNumber}
            </h2>
            <p
              style={{
                margin: '6px 0 0 0',
                fontSize: '12.5px',
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              Student number and registration audit details cannot be modified.
            </p>
          </div>

          {editError && (
            <div
              role="alert"
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                backgroundColor: 'var(--color-roles-error-container)',
                color: 'var(--color-roles-on-error-container)',
                fontSize: '12.5px',
                fontWeight: 600,
              }}
            >
              {editError}
            </div>
          )}

          <form
            onSubmit={handleEditDirectorySubmit}
            noValidate
            style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
            <div>
              <label
                htmlFor="edit-intake-name"
                style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}
              >
                Student Full Name
              </label>
              <input
                id="edit-intake-name"
                type="text"
                value={editFormData.name}
                onChange={(e) => setEditFormData((p) => ({ ...p, name: e.target.value }))}
                style={getFieldStyle('name')}
              />
              <FieldError id="edit-intake-name-err" message={editFieldErrors.name} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
              <div>
                <label
                  htmlFor="edit-intake-class"
                  style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}
                >
                  Intended Class
                </label>
                <select
                  id="edit-intake-class"
                  value={editFormData.intendedClass}
                  onChange={(e) => setEditFormData((p) => ({ ...p, intendedClass: e.target.value }))}
                  style={getFieldStyle('intendedClass')}
                >
                  <option value="">Select class...</option>
                  {availableClasses.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
                <FieldError id="edit-intake-class-err" message={editFieldErrors.intendedClass} />
              </div>

              <div>
                <label
                  htmlFor="edit-intake-session"
                  style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}
                >
                  Academic Session
                </label>
                <select
                  id="edit-intake-session"
                  value={editFormData.sessionYear}
                  onChange={(e) => setEditFormData((p) => ({ ...p, sessionYear: e.target.value }))}
                  style={getFieldStyle('sessionYear')}
                >
                  {availableSessions.map((sess) => (
                    <option key={sess} value={sess}>
                      {sess}
                    </option>
                  ))}
                </select>
                <FieldError id="edit-intake-session-err" message={editFieldErrors.sessionYear} />
              </div>
            </div>

            <div>
              <label
                htmlFor="edit-intake-guardian-name"
                style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}
              >
                Parent/Guardian Full Name
              </label>
              <input
                id="edit-intake-guardian-name"
                type="text"
                value={editFormData.guardianName}
                onChange={(e) => setEditFormData((p) => ({ ...p, guardianName: e.target.value }))}
                style={getFieldStyle('guardianName')}
              />
              <FieldError id="edit-intake-gname-err" message={editFieldErrors.guardianName} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
              <div>
                <label
                  htmlFor="edit-intake-guardian-phone"
                  style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}
                >
                  Guardian Phone
                </label>
                <input
                  id="edit-intake-guardian-phone"
                  type="tel"
                  value={editFormData.guardianPhone}
                  onChange={(e) => setEditFormData((p) => ({ ...p, guardianPhone: e.target.value }))}
                  style={getFieldStyle('guardianPhone')}
                />
                <FieldError id="edit-intake-gphone-err" message={editFieldErrors.guardianPhone} />
              </div>

              <div>
                <label
                  htmlFor="edit-intake-guardian-email"
                  style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}
                >
                  Guardian Email
                </label>
                <input
                  id="edit-intake-guardian-email"
                  type="email"
                  value={editFormData.guardianEmail}
                  onChange={(e) =>
                    setEditFormData((p) => ({ ...p, guardianEmail: e.target.value.toLowerCase() }))
                  }
                  style={getFieldStyle('guardianEmail')}
                />
                <FieldError id="edit-intake-gemail-err" message={editFieldErrors.guardianEmail} />
              </div>
            </div>

            <div>
              <label
                htmlFor="edit-intake-notes"
                style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}
              >
                Notes
              </label>
              <textarea
                id="edit-intake-notes"
                rows={2}
                maxLength={500}
                value={editFormData.notes}
                onChange={(e) => setEditFormData((p) => ({ ...p, notes: e.target.value }))}
                style={{ ...getFieldStyle('notes'), resize: 'vertical' }}
              />
              <FieldError id="edit-intake-notes-err" message={editFieldErrors.notes} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}>
              <button
                type="button"
                disabled={isPending}
                onClick={() => setEditingDirectoryStudent(null)}
                style={{
                  padding: '10px 18px',
                  backgroundColor: 'transparent',
                  color: 'var(--color-roles-on-surface)',
                  border: '1px solid var(--color-roles-outline-color)',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                style={{
                  padding: '10px 18px',
                  backgroundColor: 'var(--color-roles-primary)',
                  color: 'var(--color-roles-on-primary)',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  cursor: isPending ? 'not-allowed' : 'pointer',
                }}
              >
                {isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </IntakeModal>
      )}

      {failureModal && failureCopy && (
        <IntakeModal
          open
          variant="error"
          titleId="intake-error-title"
          onClose={closeFailureModal}
        >
          <div>
            <p
              style={{
                margin: '0 0 4px 0',
                fontSize: 'var(--typography-label-small-fontsize)',
                fontWeight: 700,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                color: 'var(--color-roles-error)',
              }}
            >
              Student number generation
            </p>
            <h2
              id="intake-error-title"
              data-modal-autofocus
              tabIndex={-1}
              style={{
                margin: 0,
                fontSize: 'var(--typography-headline-small-fontsize)',
                color: 'var(--color-roles-on-surface)',
              }}
            >
              {failureCopy.title}
            </h2>
            <p
              style={{
                margin: '8px 0 0 0',
                fontSize: 'var(--typography-body-medium-fontsize)',
                color: 'var(--color-roles-on-surface-variant)',
                lineHeight: 1.5,
              }}
            >
              {failureCopy.message}
            </p>
          </div>

          {failureModal.code === 'validation' && (
            <p
              style={{
                margin: 0,
                fontSize: 'var(--typography-body-small-fontsize)',
                color: 'var(--color-roles-error)',
              }}
            >
              Correct the highlighted fields below, then submit again.
            </p>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            {failureModal.code === 'session_expired' && (
              <Link
                href="/auth?view=login&returnUrl=/students"
                style={{
                  padding: '10px 20px',
                  backgroundColor: 'var(--color-roles-primary)',
                  color: 'var(--color-roles-on-primary)',
                  borderRadius: '8px',
                  fontFamily: 'var(--typography-label-large-fontfamily)',
                  fontSize: 'var(--typography-label-large-fontsize)',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                Sign in again
              </Link>
            )}
            <button
              type="button"
              onClick={closeFailureModal}
              style={{
                padding: '10px 20px',
                backgroundColor:
                  failureModal.code === 'session_expired'
                    ? 'transparent'
                    : 'var(--color-roles-error)',
                color:
                  failureModal.code === 'session_expired'
                    ? 'var(--color-roles-on-surface)'
                    : '#ffffff',
                border:
                  failureModal.code === 'session_expired'
                    ? '1px solid var(--color-roles-outline)'
                    : 'none',
                borderRadius: '8px',
                fontFamily: 'var(--typography-label-large-fontfamily)',
                fontSize: 'var(--typography-label-large-fontsize)',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {failureActionLabel}
            </button>
          </div>
        </IntakeModal>
      )}
    </div>
  );
}
