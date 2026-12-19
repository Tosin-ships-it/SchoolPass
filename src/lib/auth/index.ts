import 'server-only';
import { cookies } from 'next/headers';
import {
  hashPassword,
  verifyPassword,
  needsRehash,
  generateSecureToken,
  hashToken,
  signSessionPayload,
  verifySessionPayload,
  validatePasswordStrengthAsync,
} from './crypto';
import {
  checkPersistentIpRateLimit,
  recordPersistentIpFailedAttempt,
} from './rateLimit';
import {
  findParentByEmail,
  requestParentAccountDeletion,
  cancelParentAccountDeletion,
  findParentById,
  createParent,
  updateParent,
  conditionallyRehashParentPassword,
  findStaffByEmail,
  findStaffById,
  createStaffUser,
  updateStaffPassword,
  conditionallyRehashStaffPassword,
  saveVerificationToken,
  findVerificationTokenByHash,
  deleteVerificationToken,
  savePasswordResetToken,
  findPasswordResetTokenByHash,
  deletePasswordResetToken,
  createSessionRecord,
  findSessionRecord,
  deleteSessionRecord,
  touchStaffSessionRecord,
  deleteAllUserSessions,
  getParentStudentLinks,
  isParentLinkedToStudent,
  createStudentLinkRequest,
  getParentLinkRequests,
  getAllStudentLinkRequests,
  approveStudentLinkRequest,
  rejectStudentLinkRequest,
  getAllParentStudentLinks,
  removeParentStudentLink,
  registerIntendingStudent,
  updateIntendingStudent,
  getIntendingStudents,
  DEFAULT_SCHOOL_CLASSES,
  getConfiguredClasses,
  getConfiguredSessions,
  findIntendingStudentById,
  findIntendingStudentByNumber,
  setStaffFrontDeskPermission,
  getAllStaffUsers,
  extractIntakeYear,
  formatStudentNumber,
  type ParentAccount,
  type StaffAccount,
  type StaffSummary,
  type SessionRecord,
  type ParentStudentLink,
  type StudentLinkRequestRecord,
  type LinkRequestStatus,
  type IntendingStudentInput,
  type IntendingStudentRecord,
} from './store';
import { logEvent } from '@/lib/logging';
import { resolvePostLoginRedirect } from './redirects';
import {
  triggerWelcomeEmail,
  sendWelcomeEmail,
  buildWelcomeEmailHtml,
  buildWelcomeEmailText,
  triggerVerificationEmail,
  sendVerificationEmail,
  buildVerificationEmailHtml,
  buildVerificationEmailText,
  triggerPasswordResetEmail,
  sendPasswordResetEmail,
  buildPasswordResetEmailHtml,
  buildPasswordResetEmailText,
  getAppBaseUrl,
  isDevStubsEnabled,
  type SendWelcomeEmailParams,
  type SendVerificationEmailParams,
  type SendPasswordResetEmailParams,
  type SendEmailResult,
} from './email';

export const SESSION_COOKIE_NAME = 'schoolpass_session';
export const SESSION_DURATION_DAYS = 7;
export const DELETION_GRACE_PERIOD_DAYS = 7; // Step 6: 7-day grace period before purge // RULES_CONFIG Rule 5: 7 days
export const SESSION_DURATION_MS = SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000;

/**
 * Staff Session Inactivity Timeout Configuration:
 * Staff accounts must not remain authenticated indefinitely, especially on shared school computers.
 * 15-minute inactivity timeout enforced on the server across all staff roles (Admin, Front Desk, General Staff).
 */
export const STAFF_INACTIVITY_TIMEOUT_MINUTES = 15;
export const STAFF_INACTIVITY_TIMEOUT_MS = STAFF_INACTIVITY_TIMEOUT_MINUTES * 60 * 1000;

/**
 * Soft Gating vs Hard Gating Policy Configuration:
 * - Hard Gating: Stops user after registration, requires email verification before any session is issued.
 * - Soft Gating: Creates account and logs user in immediately with persistent warning banner and server-side mutation barriers.
 * Active by default on feat/soft-gating branch unless GATING_MODE=hard is explicitly set.
 */
export function isSoftGatingEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_GATING_MODE === 'hard' || process.env.GATING_MODE === 'hard') {
    return false;
  }
  return true;
}

export interface AuthSession {
  sessionId: string;
  userId: string;
  role: 'parent' | 'staff' | 'admin';
  user: {
    id: string;
    name: string;
    email: string;
  };
  isLinked?: boolean; // For parents: whether they have any linked students
  isEmailVerified?: boolean;
  emailVerifiedAt?: Date | null;
}

export interface SessionCookieOptions {
  isPersistent?: boolean;
}

// Helper to set session cookie
export async function setSessionCookie(
  signedSessionToken: string,
  options?: SessionCookieOptions | boolean
): Promise<void> {
  const isPersistent = typeof options === 'boolean' ? options : (options?.isPersistent ?? true);
  const cookieStore = await cookies();

  const cookieOptions: {
    httpOnly: boolean;
    secure: boolean;
    sameSite: 'lax';
    path: string;
    maxAge?: number;
  } = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  };

  // Only persistent sessions (e.g. parents) specify maxAge.
  // Staff sessions omit maxAge to produce a browser-session cookie.
  if (isPersistent) {
    cookieOptions.maxAge = SESSION_DURATION_DAYS * 24 * 60 * 60;
  }

  cookieStore.set(SESSION_COOKIE_NAME, signedSessionToken, cookieOptions);
}

// Helper to clear session cookie
export async function clearSessionCookie(): Promise<void> {
  try {
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE_NAME);
  } catch {
    // Gracefully handle contexts where cookies cannot be mutated (e.g. RSC render or test harness)
  }
}

/**
 * Get the currently authenticated session from request cookies.
 */
export async function getSession(): Promise<AuthSession | null> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!sessionCookie) return null;

    const sessionId = verifySessionPayload(sessionCookie);
    if (!sessionId) return null;

    const session = await findSessionRecord(sessionId);
    if (!session) {
      await clearSessionCookie();
      return null;
    }

    if (session.role === 'parent') {
      const parent = await findParentById(session.userId);
      if (!parent) return null;
      if (parent.isLocked) return null; // Deletion request locks account immediately
      if (!isSoftGatingEnabled() && !parent.emailVerifiedAt) return null;

      const links = await getParentStudentLinks(parent.id);
      return {
        sessionId: session.id,
        userId: parent.id,
        role: 'parent',
        user: {
          id: parent.id,
          name: parent.name,
          email: parent.email,
        },
        isLinked: links.length > 0,
        isEmailVerified: Boolean(parent.emailVerifiedAt),
        emailVerifiedAt: parent.emailVerifiedAt,
      };
    } else {
      const staff = await findStaffById(session.userId);
      if (!staff) return null;

      // Staff Inactivity Timeout Sliding Window:
      // Slide the session expiry to 15 minutes from now for active staff.
      // Throttle DB updates so we only update if at least 15 seconds have elapsed.
      const now = Date.now();
      const currentRemainingMs = session.expiresAt.getTime() - now;
      if (currentRemainingMs < STAFF_INACTIVITY_TIMEOUT_MS - 15_000) {
        const nextExpiresAt = new Date(now + STAFF_INACTIVITY_TIMEOUT_MS);
        await touchStaffSessionRecord(session.id, nextExpiresAt);
        session.expiresAt = nextExpiresAt;
      }

      return {
        sessionId: session.id,
        userId: staff.id,
        role: staff.role.toLowerCase() as 'staff' | 'admin',
        user: {
          id: staff.id,
          name: staff.name,
          email: staff.email,
        },
      };
    }
  } catch {
    return null;
  }
}

/**
 * Assert that the current session is an authenticated staff or admin session.
 * Parents and unauthenticated callers are strictly blocked.
 */
export async function assertStaffSession(): Promise<{
  authorized: boolean;
  session?: AuthSession;
  error?: string;
}> {
  const session = await getSession();
  if (!session) {
    return { authorized: false, error: 'Authentication required.' };
  }

  if (session.role !== 'staff' && session.role !== 'admin') {
    return { authorized: false, session, error: 'Unauthorized. Staff privileges required.' };
  }

  return { authorized: true, session };
}

/**
 * Assert that the current session is an authenticated admin session.
 * Staff without admin role, parents, and unauthenticated callers are strictly blocked.
 */
export async function assertAdminSession(): Promise<{
  authorized: boolean;
  session?: AuthSession;
  error?: string;
}> {
  const session = await getSession();
  if (!session) {
    return { authorized: false, error: 'Authentication required.' };
  }

  if (session.role !== 'admin') {
    return { authorized: false, session, error: 'Unauthorized. Admin privileges required.' };
  }

  return { authorized: true, session };
}

/**
 * Assert that the current session has front-desk privileges.
 * Admin users are granted access implicitly.
 * Teaching/general staff must have isFrontDesk explicitly set to true.
 * Parents and unauthenticated callers are strictly blocked.
 */
export async function assertFrontDeskAccess(): Promise<{
  authorized: boolean;
  session?: AuthSession;
  error?: string;
}> {
  const session = await getSession();
  if (!session) {
    return { authorized: false, error: 'Authentication required.' };
  }

  if (session.role === 'admin') {
    return { authorized: true, session };
  }

  if (session.role === 'staff') {
    const staff = await findStaffById(session.userId);
    if (staff?.isFrontDesk) {
      return { authorized: true, session };
    }
    return { authorized: false, session, error: 'Unauthorized. Front-desk permissions required.' };
  }

  return { authorized: false, session, error: 'Unauthorized. Staff privileges required.' };
}

/**
 * Parent self-registration (Addendum v6.1 §5.1).
 */
export async function registerParent(params: {
  name: string;
  email: string;
  password: string;
  studentNumber?: string;
}): Promise<{
  success: boolean;
  error?: string;
  verificationToken?: string;
  parentId?: string;
  isSoftGated?: boolean;
  studentLink?: {
    success: boolean;
    error?: string;
    requestId?: string;
    studentName?: string;
    className?: string;
  };
}> {
  const email = params.email.trim().toLowerCase();
  const name = params.name.trim();
  const password = params.password.trim();

  if (!name || name.length < 2) {
    return { success: false, error: 'Please enter your full name.' };
  }

  const nameParts = name.split(/\s+/).filter(Boolean);
  if (nameParts.length < 2) {
    return { success: false, error: 'Please enter your first and last name.' };
  }
  if (!nameParts.every((part) => part.length >= 2)) {
    return { success: false, error: 'Each name must be at least 2 characters long.' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { success: false, error: 'Please enter a valid email address.' };
  }

  const strengthCheck = await validatePasswordStrengthAsync(password);
  if (!strengthCheck.valid) {
    return { success: false, error: strengthCheck.reason };
  }

  // Check if parent account already exists
  const existing = await findParentByEmail(email);
  if (existing) {
    // Return generic/safe response
    return {
      success: false,
      error: 'An account with this email address already exists. Please sign in or reset your password.',
    };
  }

  const passwordHash = await hashPassword(password);
  const parent = await createParent({
    name,
    email,
    passwordHash,
    previousPasswordHashes: [passwordHash],
    emailVerifiedAt: null,
  });

  // Generate email verification token (expires in 24 hours)
  const rawToken = generateSecureToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await saveVerificationToken(email, tokenHash, expiresAt);

  logEvent({
    level: 'info',
    event: 'parent_registered',
    actorType: 'parent',
    actorId: parent.id,
    outcome: 'success',
  });

  // Asynchronously dispatch welcome email in the background without delaying registration response
  triggerWelcomeEmail({
    to: email,
    name: parent.name,
    userId: parent.id,
    actorType: 'parent',
  });

  // Asynchronously dispatch email verification link
  triggerVerificationEmail({
    to: email,
    token: rawToken,
    name: parent.name,
    userId: parent.id,
    actorType: 'parent',
  });

  // If student number is provided, submit student-linking request immediately
  let studentLink:
    | {
        success: boolean;
        error?: string;
        requestId?: string;
      }
    | undefined = undefined;

  if (params.studentNumber && params.studentNumber.trim().length > 0) {
    studentLink = await submitStudentLinkRequest(parent.id, params.studentNumber.trim());
  }

  // Soft Gating: Issue active authenticated session immediately upon registration
  let isSoftGated = false;
  if (isSoftGatingEnabled()) {
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
    const sessionRecord = await createSessionRecord(parent.id, 'parent', expiresAt);
    const signedToken = signSessionPayload(sessionRecord.id);
    await setSessionCookie(signedToken);
    isSoftGated = true;
  }

  return {
    success: true,
    verificationToken: rawToken,
    parentId: parent.id,
    studentLink,
    isSoftGated,
  };
}

/**
 * Retry student linking request during registration before email verification.
 * Authenticated via the cryptographic verification token issued to the parent.
 */
export async function retryRegistrationStudentLink(params: {
  email: string;
  verificationToken: string;
  studentNumber: string;
}): Promise<{
  success: boolean;
  error?: string;
  requestId?: string;
  studentName?: string;
  className?: string;
}> {
  const email = params.email.trim().toLowerCase();
  const rawToken = params.verificationToken.trim();
  const studentNumber = params.studentNumber.trim();

  if (!email || !rawToken || !studentNumber) {
    return { success: false, error: 'Email, verification token, and student number are required.' };
  }

  const tokenHash = hashToken(rawToken);
  const tokenRecord = await findVerificationTokenByHash(tokenHash);

  if (!tokenRecord || tokenRecord.email.toLowerCase() !== email) {
    return { success: false, error: 'Invalid or expired registration session.' };
  }

  if (tokenRecord.expiresAt.getTime() < Date.now()) {
    return { success: false, error: 'Verification token has expired. Please sign in or request a new link.' };
  }

  const parent = await findParentByEmail(email);
  if (!parent) {
    return { success: false, error: 'Parent account not found.' };
  }

  return submitStudentLinkRequest(parent.id, studentNumber);
}

/**
 * Verify parent email address (Addendum v6.1 §5.1, §5.4).
 */
export async function verifyEmail(token: string): Promise<{ success: boolean; error?: string }> {
  if (!token || token.trim().length === 0) {
    return { success: false, error: 'Invalid or missing verification token.' };
  }

  const tokenHash = hashToken(token.trim());
  const tokenRecord = await findVerificationTokenByHash(tokenHash);

  if (!tokenRecord) {
    return { success: false, error: 'Verification token is invalid or has already been used.' };
  }

  if (tokenRecord.expiresAt.getTime() < Date.now()) {
    await deleteVerificationToken(tokenHash);
    return { success: false, error: 'Verification link has expired. Please request a new one.' };
  }

  const parent = await findParentByEmail(tokenRecord.email);
  if (!parent) {
    await deleteVerificationToken(tokenHash);
    return { success: false, error: 'Account not found.' };
  }

  await updateParent(parent.id, { emailVerifiedAt: new Date() });
  await deleteVerificationToken(tokenHash);

  logEvent({
    level: 'info',
    event: 'parent_email_verified',
    actorType: 'parent',
    actorId: parent.id,
    outcome: 'success',
  });

  return { success: true };
}

/**
 * Resend email verification link.
 */
export async function resendVerificationEmail(email: string): Promise<{ success: boolean; verificationToken?: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const parent = await findParentByEmail(normalizedEmail);

  if (!parent || parent.emailVerifiedAt) {
    // Return generic success to avoid email enumeration
    return { success: true };
  }

  const rawToken = generateSecureToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await saveVerificationToken(normalizedEmail, tokenHash, expiresAt);

  // Dispatch fresh verification link via email
  triggerVerificationEmail({
    to: normalizedEmail,
    token: rawToken,
    name: parent.name,
    userId: parent.id,
    actorType: 'parent',
  });

  return { success: true, verificationToken: rawToken };
}

/**
 * Parent login.
 */
export async function loginParent(
  emailInput: string,
  passwordInput: string,
  ip = 'unknown'
): Promise<{
  success: boolean;
  error?: string;
  errorCode?: string;
  canCancel?: boolean;
  scheduledDeletionAt?: Date | null;
}> {
  const email = emailInput.trim().toLowerCase();
  const trimmedPassword = passwordInput.trim();

  
  const rateCheck = await checkPersistentIpRateLimit(ip, 'parent_auth');
  if (!rateCheck.allowed) {
    return {
      success: false,
      error: `Too many failed sign-in attempts. Please try again in ${rateCheck.retryAfterSeconds} seconds.`,
      errorCode: 'RATE_LIMITED',
    };
  }

  const parent = await findParentByEmail(email);
  if (!parent) {
    await recordPersistentIpFailedAttempt(ip, 'parent_auth');
    logEvent({
      level: 'warn',
      event: 'parent_login_failed',
      actorType: 'parent',
      outcome: 'failure',
    });
    return { success: false, error: 'Invalid email or password.' };
  }


  // Safe Two-Stage Verification:
  // 1. Primary check against trimmed password
  let passwordValid = await verifyPassword(trimmedPassword, parent.passwordHash);
  let migratedTrimmed = false;

  // 2. Fallback check against raw untrimmed password if input had whitespace and primary check failed
  if (!passwordValid && passwordInput !== trimmedPassword) {
    const rawMatches = await verifyPassword(passwordInput, parent.passwordHash);
    if (rawMatches) {
      passwordValid = true;
      migratedTrimmed = true;
    }
  }

  if (!passwordValid) {
    await recordPersistentIpFailedAttempt(ip, 'parent_auth');
    logEvent({
      level: 'warn',
      event: 'parent_login_failed',
      actorType: 'parent',
      actorId: parent.id,
      outcome: 'failure',
    });
    return { success: false, error: 'Invalid email or password.' };
  }

  // Account lock / scheduled-deletion status is only disclosed AFTER rate limiting and a valid password.
  const lockResult = describeParentLock(parent);
  if (lockResult) {
    return lockResult;
  }

  // Transparent Migration & Rehash (Argon2id upgrade and whitespace trimming):
  // Await rehash if stored hash is legacy scrypt, parameters need upgrade, or untrimmed fallback matched.
  // Uses optimistic concurrency check so concurrent password changes or resets are never overwritten.
  if (needsRehash(parent.passwordHash) || migratedTrimmed) {
    try {
      const newHash = await hashPassword(trimmedPassword);
      const updated = await conditionallyRehashParentPassword(parent.id, parent.passwordHash, newHash);
      if (updated) {
        logEvent({
          level: 'info',
          event: migratedTrimmed ? 'parent_password_trimmed_migrated' : 'parent_password_rehashed',
          actorType: 'parent',
          actorId: parent.id,
          outcome: 'success',
        });
      } else {
        // Skipped safely if a concurrent password change or reset occurred
        logEvent({
          level: 'warn',
          event: 'parent_password_rehash_skipped_concurrent_change',
          actorType: 'parent',
          actorId: parent.id,
          outcome: 'failure',
        });
      }
    } catch {
      // Fail-safe: persistence or hashing error does not reject an already valid login
      logEvent({
        level: 'error',
        event: 'parent_password_rehash_failed',
        actorType: 'parent',
        actorId: parent.id,
        outcome: 'failure',
      });
    }
  }

  if (!parent.emailVerifiedAt && !isSoftGatingEnabled()) {
    return {
      success: false,
      error: 'Please verify your email address before signing in. Check your inbox for the verification link.',
      errorCode: 'EMAIL_NOT_VERIFIED',
    };
  }

  // Under Natural Expiry policy, successful logins do not wipe the shared IP counter,
  // preventing attackers on shared NATs from resetting the failure threshold.

  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  const session = await createSessionRecord(parent.id, 'parent', expiresAt);
  const signedToken = signSessionPayload(session.id);
  await setSessionCookie(signedToken);

  logEvent({
    level: 'info',
    event: 'parent_login_success',
    actorType: 'parent',
    actorId: parent.id,
    outcome: 'success',
  });

  return { success: true };
}

/**
 * Staff / Admin login.
 */
export async function loginStaff(
  emailInput: string,
  passwordInput: string,
  ip = 'unknown'
): Promise<{ success: boolean; error?: string; errorCode?: string; role?: 'STAFF' | 'ADMIN' }> {
  const email = emailInput.trim().toLowerCase();
  const trimmedPassword = passwordInput.trim();

  const rateCheck = await checkPersistentIpRateLimit(ip, 'staff_auth');
  if (!rateCheck.allowed) {
    return {
      success: false,
      error: `Too many failed sign-in attempts. Please try again in ${rateCheck.retryAfterSeconds} seconds.`,
      errorCode: 'RATE_LIMITED',
    };
  }

  const staff = await findStaffByEmail(email);
  if (!staff) {
    await recordPersistentIpFailedAttempt(ip, 'staff_auth');
    logEvent({
      level: 'warn',
      event: 'staff_login_failed',
      actorType: 'staff',
      outcome: 'failure',
    });
    return { success: false, error: 'Invalid staff email or password.' };
  }

  // Safe Two-Stage Verification:
  // 1. Primary check against trimmed password
  let passwordValid = await verifyPassword(trimmedPassword, staff.passwordHash);
  let migratedTrimmed = false;

  // 2. Fallback check against raw untrimmed password if input had whitespace and primary check failed
  if (!passwordValid && passwordInput !== trimmedPassword) {
    const rawMatches = await verifyPassword(passwordInput, staff.passwordHash);
    if (rawMatches) {
      passwordValid = true;
      migratedTrimmed = true;
    }
  }

  if (!passwordValid) {
    await recordPersistentIpFailedAttempt(ip, 'staff_auth');
    logEvent({
      level: 'warn',
      event: 'staff_login_failed',
      actorType: 'staff',
      actorId: staff.id,
      outcome: 'failure',
    });
    return { success: false, error: 'Invalid staff email or password.' };
  }

  // Transparent Migration & Rehash (Argon2id upgrade and whitespace trimming):
  // Await rehash if stored hash is legacy scrypt, parameters need upgrade, or untrimmed fallback matched.
  // Uses optimistic concurrency check so concurrent password changes or resets are never overwritten.
  // Sessions are explicitly preserved (not invalidated).
  if (needsRehash(staff.passwordHash) || migratedTrimmed) {
    try {
      const newHash = await hashPassword(trimmedPassword);
      const updated = await conditionallyRehashStaffPassword(staff.id, staff.passwordHash, newHash);
      if (updated) {
        logEvent({
          level: 'info',
          event: migratedTrimmed ? 'staff_password_trimmed_migrated' : 'staff_password_rehashed',
          actorType: 'staff',
          actorId: staff.id,
          outcome: 'success',
        });
      } else {
        // Skipped safely if a concurrent password change or reset occurred
        logEvent({
          level: 'warn',
          event: 'staff_password_rehash_skipped_concurrent_change',
          actorType: 'staff',
          actorId: staff.id,
          outcome: 'failure',
        });
      }
    } catch {
      // Fail-safe: persistence or hashing error does not reject an already valid login
      logEvent({
        level: 'error',
        event: 'staff_password_rehash_failed',
        actorType: 'staff',
        actorId: staff.id,
        outcome: 'failure',
      });
    }
  }

  // Under Natural Expiry policy, successful logins do not wipe the shared IP counter.

  const role = staff.role.toLowerCase() as 'staff' | 'admin';
  const expiresAt = new Date(Date.now() + STAFF_INACTIVITY_TIMEOUT_MS);
  const session = await createSessionRecord(staff.id, role, expiresAt);
  const signedToken = signSessionPayload(session.id);
  await setSessionCookie(signedToken, false);

  logEvent({
    level: 'info',
    event: 'staff_login_success',
    actorType: role,
    actorId: staff.id,
    outcome: 'success',
  });

  return { success: true, role: staff.role };
}

/**
 * Describes why a parent account cannot sign in because of a deletion lock.
 * MUST only be called after rate limiting and successful password verification so that
 * lock / scheduled-deletion status is never disclosed to an unauthenticated caller.
 */
function describeParentLock(parent: ParentAccount): {
  success: false;
  error: string;
  errorCode: string;
  canCancel?: boolean;
  scheduledDeletionAt?: Date | null;
} | null {
  if (!parent.isLocked) {
    return null;
  }

  if (
    !parent.anonymizedAt &&
    parent.scheduledDeletionAt &&
    parent.scheduledDeletionAt.getTime() > Date.now()
  ) {
    const scheduledDateStr = parent.scheduledDeletionAt.toISOString().split('T')[0];
    return {
      success: false,
      error: `Your account is scheduled for deletion on ${scheduledDateStr}. You have a 7-day grace period to cancel deletion and restore your account.`,
      errorCode: 'ACCOUNT_SCHEDULED_FOR_DELETION',
      canCancel: true,
      scheduledDeletionAt: parent.scheduledDeletionAt,
    };
  }

  return {
    success: false,
    error: 'This account has been permanently deleted.',
    errorCode: 'ACCOUNT_DELETED',
  };
}

export type UnifiedPortal = 'parent' | 'staff';

export interface UnifiedLoginOptions {
  ip?: string;
  /**
   * Parent-only convenience flag. Parent sessions are always persistent (7 days) and staff
   * sessions are never persistent, so this value is intentionally never consulted when
   * issuing a staff session cookie.
   */
  rememberMe?: boolean;
  /** Only used to disambiguate when the SAME credentials are valid for both account types. */
  portalChoice?: UnifiedPortal;
  returnUrl?: string | null;
}

export interface UnifiedLoginResult {
  success: boolean;
  error?: string;
  errorCode?: string;
  role?: 'parent' | 'staff' | 'admin';
  redirectTo?: string;
  requiresPortalChoice?: boolean;
  portals?: UnifiedPortal[];
  canCancel?: boolean;
  scheduledDeletionAt?: Date | null;
}

const UNIFIED_IP_RATE_SCOPE = 'unified_auth';
const UNIFIED_ACCOUNT_RATE_SCOPE = 'unified_auth_account';
const UNIFIED_GENERIC_FAILURE = 'Invalid email or password.';

let dummyPasswordHashPromise: Promise<string> | null = null;

/**
 * Lazily computed Argon2id hash used to equalise verification cost when an account is absent,
 * so response time does not reveal which account tables contain the supplied email.
 */
function getDummyPasswordHash(): Promise<string> {
  if (!dummyPasswordHashPromise) {
    dummyPasswordHashPromise = hashPassword('schoolpass-timing-equaliser-not-a-real-password');
  }
  return dummyPasswordHashPromise;
}

async function verifyWithTrimFallback(
  storedHash: string,
  rawPassword: string,
  trimmedPassword: string
): Promise<{ valid: boolean; migratedTrimmed: boolean }> {
  let valid = await verifyPassword(trimmedPassword, storedHash);
  let migratedTrimmed = false;

  if (!valid && rawPassword !== trimmedPassword) {
    if (await verifyPassword(rawPassword, storedHash)) {
      valid = true;
      migratedTrimmed = true;
    }
  }

  return { valid, migratedTrimmed };
}

async function rehashAfterUnifiedLogin(
  kind: 'parent' | 'staff',
  account: { id: string; passwordHash: string },
  trimmedPassword: string,
  migratedTrimmed: boolean
): Promise<void> {
  if (!needsRehash(account.passwordHash) && !migratedTrimmed) {
    return;
  }

  try {
    const newHash = await hashPassword(trimmedPassword);
    const updated =
      kind === 'parent'
        ? await conditionallyRehashParentPassword(account.id, account.passwordHash, newHash)
        : await conditionallyRehashStaffPassword(account.id, account.passwordHash, newHash);

    logEvent({
      level: updated ? 'info' : 'warn',
      event: updated
        ? migratedTrimmed
          ? `${kind}_password_trimmed_migrated`
          : `${kind}_password_rehashed`
        : `${kind}_password_rehash_skipped_concurrent_change`,
      actorType: kind,
      actorId: account.id,
      outcome: updated ? 'success' : 'failure',
    });
  } catch {
    logEvent({
      level: 'error',
      event: `${kind}_password_rehash_failed`,
      actorType: kind,
      actorId: account.id,
      outcome: 'failure',
    });
  }
}

/**
 * Unified sign-in for Parent and Staff/Admin accounts.
 *
 * - The account type is always derived on the server from which table's credentials verify.
 * - The two account models and their session policies remain strictly separate; a successful
 *   login issues exactly one single-role session.
 * - Rate limiting is applied per IP and per account BEFORE any account lookup.
 * - Both tables are always probed and both verifications always run (against a dummy hash when
 *   an account is absent) to avoid email-existence timing leaks.
 * - Account lock / scheduled-deletion / verification status is only disclosed after the password
 *   has been verified.
 * - If the same credentials are valid for both account types, no session is issued until the
 *   caller resubmits the credentials with an explicit portal choice.
 */
export async function loginUnified(
  emailInput: string,
  passwordInput: string,
  options: UnifiedLoginOptions = {}
): Promise<UnifiedLoginResult> {
  const ip = options.ip ?? 'unknown';
  const email = emailInput.trim().toLowerCase();
  const trimmedPassword = passwordInput.trim();

  const [ipCheck, accountCheck] = await Promise.all([
    checkPersistentIpRateLimit(ip, UNIFIED_IP_RATE_SCOPE),
    checkPersistentIpRateLimit(email, UNIFIED_ACCOUNT_RATE_SCOPE),
  ]);
  if (!ipCheck.allowed || !accountCheck.allowed) {
    const retryAfterSeconds = Math.max(ipCheck.retryAfterSeconds ?? 0, accountCheck.retryAfterSeconds ?? 0);
    return {
      success: false,
      error: `Too many failed sign-in attempts. Please try again in ${retryAfterSeconds} seconds.`,
      errorCode: 'RATE_LIMITED',
    };
  }

  const [parent, staff] = await Promise.all([findParentByEmail(email), findStaffByEmail(email)]);
  const dummyHash = !parent || !staff ? await getDummyPasswordHash() : '';

  const [parentCheck, staffCheck] = await Promise.all([
    verifyWithTrimFallback(parent?.passwordHash ?? dummyHash, passwordInput, trimmedPassword),
    verifyWithTrimFallback(staff?.passwordHash ?? dummyHash, passwordInput, trimmedPassword),
  ]);

  const parentMatched = Boolean(parent) && parentCheck.valid;
  const staffMatched = Boolean(staff) && staffCheck.valid;

  const failGeneric = async (): Promise<UnifiedLoginResult> => {
    await Promise.all([
      recordPersistentIpFailedAttempt(ip, UNIFIED_IP_RATE_SCOPE),
      recordPersistentIpFailedAttempt(email, UNIFIED_ACCOUNT_RATE_SCOPE),
    ]);

    if (!parent && !staff) {
      logEvent({ level: 'warn', event: 'parent_login_failed', actorType: 'parent', outcome: 'failure' });
    }
    if (parent) {
      logEvent({
        level: 'warn',
        event: 'parent_login_failed',
        actorType: 'parent',
        actorId: parent.id,
        outcome: 'failure',
      });
    }
    if (staff) {
      logEvent({
        level: 'warn',
        event: 'staff_login_failed',
        actorType: 'staff',
        actorId: staff.id,
        outcome: 'failure',
      });
    }
    return { success: false, error: UNIFIED_GENERIC_FAILURE };
  };

  if (!parentMatched && !staffMatched) {
    return await failGeneric();
  }

  // Password is valid for at least one account: status checks may now be disclosed.
  let parentBlock: UnifiedLoginResult | null = null;
  if (parentMatched && parent) {
    const lock = describeParentLock(parent);
    if (lock) {
      parentBlock = lock;
    } else if (!parent.emailVerifiedAt && !isSoftGatingEnabled()) {
      parentBlock = {
        success: false,
        error: 'Please verify your email address before signing in. Check your inbox for the verification link.',
        errorCode: 'EMAIL_NOT_VERIFIED',
      };
    }
  }

  const parentUsable = parentMatched && !parentBlock;
  const staffUsable = staffMatched;

  if (!parentUsable && !staffUsable) {
    return parentBlock ?? (await failGeneric());
  }

  let chosen: UnifiedPortal;
  if (parentUsable && staffUsable) {
    if (!options.portalChoice) {
      return { success: false, requiresPortalChoice: true, portals: ['parent', 'staff'] };
    }
    chosen = options.portalChoice;
  } else {
    chosen = parentUsable ? 'parent' : 'staff';
    if (options.portalChoice && options.portalChoice !== chosen) {
      return await failGeneric();
    }
  }

  if (chosen === 'parent' && parent) {
    await rehashAfterUnifiedLogin('parent', parent, trimmedPassword, parentCheck.migratedTrimmed);

    // Parent policy: 7-day server expiry and persistent cookie.
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
    const session = await createSessionRecord(parent.id, 'parent', expiresAt);
    await setSessionCookie(signSessionPayload(session.id), true);

    logEvent({
      level: 'info',
      event: 'parent_login_success',
      actorType: 'parent',
      actorId: parent.id,
      outcome: 'success',
    });

    return {
      success: true,
      role: 'parent',
      redirectTo: resolvePostLoginRedirect(options.returnUrl, 'parent'),
    };
  }

  if (staff) {
    await rehashAfterUnifiedLogin('staff', staff, trimmedPassword, staffCheck.migratedTrimmed);

    // Staff policy: 15-minute sliding inactivity window and NON-persistent cookie, regardless of rememberMe.
    const role = staff.role.toLowerCase() as 'staff' | 'admin';
    const expiresAt = new Date(Date.now() + STAFF_INACTIVITY_TIMEOUT_MS);
    const session = await createSessionRecord(staff.id, role, expiresAt);
    await setSessionCookie(signSessionPayload(session.id), false);

    logEvent({
      level: 'info',
      event: 'staff_login_success',
      actorType: role,
      actorId: staff.id,
      outcome: 'success',
    });

    return {
      success: true,
      role,
      redirectTo: resolvePostLoginRedirect(options.returnUrl, role),
    };
  }

  return await failGeneric();
}

/**
 * Password reset tokens are stored with an account-type scoped key so that a reset always
 * targets the account type that requested it, even when the same email exists in both tables.
 * The scoped key is stored in the existing `email` column (no schema change required).
 */
function buildResetTokenKey(accountType: 'parent' | 'staff', email: string): string {
  return `${accountType}:${email.trim().toLowerCase()}`;
}

function parseResetTokenKey(stored: string): { accountType: 'parent' | 'staff' | null; email: string } {
  const normalized = stored.trim().toLowerCase();
  if (normalized.startsWith('parent:')) {
    return { accountType: 'parent', email: normalized.slice('parent:'.length) };
  }
  if (normalized.startsWith('staff:')) {
    return { accountType: 'staff', email: normalized.slice('staff:'.length) };
  }
  return { accountType: null, email: normalized };
}

async function resolvePasswordResetTarget(storedKey: string): Promise<{
  parent: ParentAccount | null;
  staff: StaffAccount | null;
  ambiguous: boolean;
}> {
  const { accountType, email } = parseResetTokenKey(storedKey);

  if (accountType === 'parent') {
    return { parent: await findParentByEmail(email), staff: null, ambiguous: false };
  }
  if (accountType === 'staff') {
    return { parent: null, staff: await findStaffByEmail(email), ambiguous: false };
  }

  // Legacy unscoped token issued before account-type scoping: only safe when exactly one account exists.
  const [parent, staff] = await Promise.all([findParentByEmail(email), findStaffByEmail(email)]);
  if (parent && staff) {
    return { parent: null, staff: null, ambiguous: true };
  }
  return { parent, staff, ambiguous: false };
}

/**
 * Request password reset (Addendum §5.4, PRD §8.2: email link only).
 */
export async function requestPasswordReset(emailInput: string): Promise<{
  success: boolean;
  resetToken?: string;
}> {
  const email = emailInput.trim().toLowerCase();
  const parent = await findParentByEmail(email);
  const staff = await findStaffByEmail(email);

  if (!parent && !staff) {
    // Generic response: do not reveal whether account exists
    return { success: true };
  }

  let firstToken: string | undefined;

  // One independent, account-type scoped token (and email) per matching account.
  const targets: Array<{ type: 'parent' | 'staff'; id: string; name: string }> = [];
  if (parent) targets.push({ type: 'parent', id: parent.id, name: parent.name });
  if (staff) targets.push({ type: 'staff', id: staff.id, name: staff.name });

  for (const target of targets) {
    const rawToken = generateSecureToken();
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry
    await savePasswordResetToken(buildResetTokenKey(target.type, email), tokenHash, expiresAt);

    if (!firstToken) firstToken = rawToken;

    logEvent({
      level: 'info',
      event: 'password_reset_requested',
      actorType: target.type,
      actorId: target.id,
      outcome: 'success',
    });

    // Dispatch password reset link via email
    triggerPasswordResetEmail({
      to: email,
      token: rawToken,
      name: target.name,
      userId: target.id,
      actorType: target.type,
      accountType: target.type,
    });
  }

  return { success: true, resetToken: firstToken };
}

/**
 * Reset password using token (Addendum §5.4: single-use token, invalidates sessions, password reuse check).
 */
export async function resetPassword(
  token: string,
  newPasswordInput: string
): Promise<{ success: boolean; error?: string }> {
  if (!token || token.trim().length === 0) {
    return { success: false, error: 'Invalid or missing reset token.' };
  }

  const newPassword = newPasswordInput.trim();
  const strengthCheck = await validatePasswordStrengthAsync(newPassword);
  if (!strengthCheck.valid) {
    return { success: false, error: strengthCheck.reason };
  }

  const tokenHash = hashToken(token.trim());
  const tokenRecord = await findPasswordResetTokenByHash(tokenHash);

  if (!tokenRecord) {
    return { success: false, error: 'Password reset link is invalid or has already been used.' };
  }

  if (tokenRecord.expiresAt.getTime() < Date.now()) {
    await deletePasswordResetToken(tokenHash);
    return { success: false, error: 'Password reset link has expired. Please request a new one.' };
  }

  const target = await resolvePasswordResetTarget(tokenRecord.email);
  if (target.ambiguous) {
    await deletePasswordResetToken(tokenHash);
    return {
      success: false,
      error: 'Password reset link is invalid or has expired. Please request a new one.',
    };
  }

  const { parent, staff } = target;

  if (!parent && !staff) {
    await deletePasswordResetToken(tokenHash);
    return { success: false, error: 'Account not found.' };
  }

  const newHash = await hashPassword(newPassword);

  if (parent) {
    // Check password reuse against previous passwords (RULES_CONFIG Rule 5: last 3 passwords)
    for (const oldHash of (parent.previousPasswordHashes || []).slice(-3)) {
      const isReused = await verifyPassword(newPassword, oldHash);
      if (isReused) {
        return { success: false, error: 'You cannot reuse one of your last 3 passwords.' };
      }
    }

    const updatedPrevious = [...(parent.previousPasswordHashes || []), newHash].slice(-3);
    await updateParent(parent.id, {
      passwordHash: newHash,
      previousPasswordHashes: updatedPrevious,
      // If parent was not verified, resetting password via verified email confirms the email
      emailVerifiedAt: parent.emailVerifiedAt ?? new Date(),
    });
    // Invalidate all active sessions for this user (Addendum §5.4)
    await deleteAllUserSessions(parent.id);
  } else if (staff) {
    const isReused = await verifyPassword(newPassword, staff.passwordHash);
    if (isReused) {
      return { success: false, error: 'You cannot reuse your current password.' };
    }

    await updateStaffPassword(staff.id, newHash);
    await deleteAllUserSessions(staff.id);
  }

  await deletePasswordResetToken(tokenHash);

  logEvent({
    level: 'info',
    event: 'password_reset_completed',
    actorType: parent ? 'parent' : 'staff',
    actorId: parent ? parent.id : staff!.id,
    outcome: 'success',
  });

  return { success: true };
}

export interface LogoutResult {
  success: boolean;
  role?: 'parent' | 'staff' | 'admin';
  error?: string;
}

/**
 * Logout / Sign out.
 * Inspects server-side session role before deletion, invalidates session in DB,
 * clears the session cookie, and reports outcome honestly.
 * Accepts an optional explicit session cookie (e.g. from incoming request headers).
 */
export async function logout(explicitSessionCookie?: string): Promise<LogoutResult> {
  let userRole: 'parent' | 'staff' | 'admin' | undefined;
  let cleanupError: Error | null = null;

  try {
    let sessionCookie = explicitSessionCookie;
    if (!sessionCookie) {
      try {
        const cookieStore = await cookies();
        sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
      } catch {
        // cookies() may throw outside Next.js request context (e.g. standalone test environments)
      }
    }

    if (sessionCookie) {
      const sessionId = verifySessionPayload(sessionCookie);
      if (sessionId) {
        const session = await findSessionRecord(sessionId);
        if (session) {
          const rawRole = String(session.role || '').trim().toLowerCase();
          if (rawRole === 'staff' || rawRole === 'admin') {
            userRole = rawRole as 'staff' | 'admin';
          } else {
            userRole = 'parent';
          }
        }
        await deleteSessionRecord(sessionId);
      }
    }
  } catch (err: unknown) {
    cleanupError = err instanceof Error ? err : new Error(String(err));
    logEvent({
      level: 'error',
      event: 'logout_cleanup_failed',
      actorType: userRole || 'parent',
      outcome: 'failure',
      details: { error: cleanupError.message },
    });
  } finally {
    // Session cookie clearance must always occur
    try {
      await clearSessionCookie();
    } catch {
      // Ignore if called in an environment without cookies() support
    }
  }

  if (cleanupError) {
    return {
      success: false,
      role: userRole,
      error: 'Failed to fully invalidate server session record.',
    };
  }

  return {
    success: true,
    role: userRole,
  };
}

/**
 * Server-side Parent-to-Student authorization check (RULES_AUTH Rule 2, PRD §16, Addendum §5.3).
 */
export async function checkParentStudentAuthorization(
  parentId: string,
  studentId: string
): Promise<boolean> {
  const isLinked = await isParentLinkedToStudent(parentId, studentId);
  if (!isLinked) {
    // Failed parent-to-student check is logged (RULES_LOGGING Rule 1, RULES_AUTH Rule 9)
    logEvent({
      level: 'warn',
      event: 'parent_student_auth_check_failed',
      actorType: 'parent',
      actorId: parentId,
      entityType: 'student',
      outcome: 'failure',
    });
    return false;
  }
  return true;
}

/**
 * Submit a student number link request by a parent (PRD §5, Addendum §5.1, RULES_AUTH Rule 3).
 * Does not grant immediate access; requires staff review and approval.
 */
export async function submitStudentLinkRequest(
  parentId: string,
  studentNumber: string
): Promise<{
  success: boolean;
  error?: string;
  requestId?: string;
}> {
  const result = await createStudentLinkRequest(parentId, studentNumber);

  if (result.success && result.studentId) {
    logEvent({
      level: 'info',
      event: 'student_link_requested',
      actorType: 'parent',
      actorId: parentId,
      entityType: 'student',
      entityId: result.studentId,
      outcome: 'success',
    });
  } else {
    logEvent({
      level: 'warn',
      event: 'student_link_request_failed',
      actorType: 'parent',
      actorId: parentId,
      outcome: 'failure',
    });
  }

  return {
    success: result.success,
    error: result.error,
    requestId: result.requestId,
  };
}

/**
 * Get all student link requests for the authenticated parent.
 */
export async function getParentRequests(parentId: string): Promise<StudentLinkRequestRecord[]> {
  return getParentLinkRequests(parentId);
}

/**
 * Get student link requests for Staff & Admin review (RULES_STAFF_UI Rule 1, Rule 2).
 */
export async function getStaffLinkRequests(statusFilter?: LinkRequestStatus): Promise<StudentLinkRequestRecord[]> {
  return getAllStudentLinkRequests(statusFilter);
}

/**
 * Approve a student link request (RULES_AUTH Rule 3, RULES_STAFF_UI Rule 6).
 * Atomically creates ParentStudent link and marks request APPROVED.
 */
export async function approveLinkRequest(
  requestId: string,
  staffId: string
): Promise<{ success: boolean; error?: string }> {
  const result = await approveStudentLinkRequest(requestId, staffId);

  if (result.success && result.studentId) {
    logEvent({
      level: 'info',
      event: 'student_link_approved',
      actorType: 'staff',
      actorId: staffId,
      entityType: 'student',
      entityId: result.studentId,
      outcome: 'success',
    });
  }

  return { success: result.success, error: result.error };
}

/**
 * Reject a student link request (RULES_AUTH Rule 3, RULES_STAFF_UI Rule 6).
 */
export async function rejectLinkRequest(
  requestId: string,
  staffId: string,
  rejectionReason?: string
): Promise<{ success: boolean; error?: string }> {
  const result = await rejectStudentLinkRequest(requestId, staffId, rejectionReason);

  if (result.success && result.studentId) {
    logEvent({
      level: 'info',
      event: 'student_link_rejected',
      actorType: 'staff',
      actorId: staffId,
      entityType: 'student',
      entityId: result.studentId,
      outcome: 'success',
    });
  }

  return { success: result.success, error: result.error };
}

/**
 * List all active guardian-student links for Staff & Admin review.
 */
export async function listAllGuardianLinks() {
  return getAllParentStudentLinks();
}

/**
 * Remove an existing ParentStudent link (RULES_AUTH Rule 4, RULES_STAFF_UI Rule 6).
 */
export async function removeGuardianLink(
  linkId: string,
  staffId: string
): Promise<{ success: boolean; error?: string }> {
  const result = await removeParentStudentLink(linkId);

  if (result.success && result.studentId) {
    logEvent({
      level: 'info',
      event: 'student_link_removed',
      actorType: 'staff',
      actorId: staffId,
      entityType: 'student',
      entityId: result.studentId,
      outcome: 'success',
    });
  }

  return { success: result.success, error: result.error };
}

export { getParentStudentLinks };

/**
 * Create a staff account (Admin capability, PRD §7.2).
 * Triggers welcome email to the newly created staff user.
 */
export async function createStaffAccount(params: {
  name: string;
  email: string;
  password: string;
  role?: 'STAFF' | 'ADMIN';
}): Promise<{
  success: boolean;
  error?: string;
  staffId?: string;
}> {
  const email = params.email.trim().toLowerCase();
  const name = params.name.trim();

  if (!name || name.length < 2) {
    return { success: false, error: 'Please enter a valid name.' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { success: false, error: 'Please enter a valid email address.' };
  }

  const trimmedPassword = params.password.trim();
  const strengthCheck = await validatePasswordStrengthAsync(trimmedPassword);
  if (!strengthCheck.valid) {
    return { success: false, error: strengthCheck.reason || strengthCheck.error };
  }

  const existing = await findStaffByEmail(email);
  if (existing) {
    return { success: false, error: 'A staff account with this email address already exists.' };
  }

  const passwordHash = await hashPassword(trimmedPassword);
  const staff = await createStaffUser({
    name,
    email,
    passwordHash,
    role: params.role || 'STAFF',
  });

  logEvent({
    level: 'info',
    event: 'staff_account_created',
    actorType: 'admin',
    entityType: 'staff',
    entityId: staff.id,
    outcome: 'success',
  });

  // Asynchronously dispatch welcome email in the background without delaying creation response
  triggerWelcomeEmail({
    to: staff.email,
    name: staff.name,
    userId: staff.id,
    actorType: 'staff',
  });

  return {
    success: true,
    staffId: staff.id,
  };
}

export {
  triggerWelcomeEmail,
  sendWelcomeEmail,
  buildWelcomeEmailHtml,
  buildWelcomeEmailText,
  triggerVerificationEmail,
  sendVerificationEmail,
  buildVerificationEmailHtml,
  buildVerificationEmailText,
  triggerPasswordResetEmail,
  sendPasswordResetEmail,
  buildPasswordResetEmailHtml,
  buildPasswordResetEmailText,
  getAppBaseUrl,
  isDevStubsEnabled,
};

export type {
  ParentAccount,
  StaffAccount,
  StaffSummary,
  SessionRecord,
  ParentStudentLink,
  StudentLinkRequestRecord,
  LinkRequestStatus,
  SendWelcomeEmailParams,
  SendVerificationEmailParams,
  SendPasswordResetEmailParams,
  SendEmailResult,
  IntendingStudentInput,
  IntendingStudentRecord,
};

export {
  registerIntendingStudent,
  updateIntendingStudent,
  getIntendingStudents,
  DEFAULT_SCHOOL_CLASSES,
  getConfiguredClasses,
  getConfiguredSessions,
  findIntendingStudentById,
  findIntendingStudentByNumber,
  setStaffFrontDeskPermission,
  getAllStaffUsers,
  extractIntakeYear,
  formatStudentNumber,
  touchStaffSessionRecord,
};

export { determineDashboardLinkState, type DashboardLinkState } from './dashboard';
export {
  checkIpRateLimit,
  recordIpFailedAttempt,
  resetIpRateLimit,
  checkPersistentIpRateLimit,
  recordPersistentIpFailedAttempt,
  resetPersistentRateLimit,
  checkPersistentActorRateLimit,
  extractClientIp,
  createRateLimitResponse,
  checkActorRateLimit,
  isValidIp,
} from './rateLimit';
export { runIdempotent } from './idempotency';
export {
  validatePasswordStrength,
  validatePasswordStrengthAsync,
  isPwnedPassword,
  isCommonPassword,
} from './passwordValidation';








/**
 * Request account deletion with mandatory password verification (Step 6 Req 1).
 * Locks the account immediately, revokes all sessions, and starts the 7-day grace period.
 */
export async function requestAccountDeletion(
  parentId: string,
  passwordConfirmation: string
): Promise<{
  success: boolean;
  error?: string;
  scheduledDeletionAt?: string;
}> {
  const parent = await findParentById(parentId);
  if (!parent) {
    return { success: false, error: 'Account not found.' };
  }

  const passwordValid = await verifyPassword(passwordConfirmation.trim(), parent.passwordHash);
  if (!passwordValid) {
    return { success: false, error: 'Invalid password. Password confirmation is required to delete your account.' };
  }

  const result = await requestParentAccountDeletion(parentId, DELETION_GRACE_PERIOD_DAYS);
  await clearSessionCookie();

  logEvent({
    level: 'info',
    event: 'parent_account_deletion_requested',
    actorType: 'parent',
    actorId: parentId,
    outcome: 'success',
  });

  return {
    success: true,
    scheduledDeletionAt: result.scheduledDeletionAt.toISOString(),
  };
}

/**
 * Cancel a pending account deletion request during the 7-day grace period.
 * Requires valid password authentication, clears lock state, and restores access.
 */
export async function cancelAccountDeletion(
  email: string,
  passwordConfirmation: string
): Promise<{
  success: boolean;
  error?: string;
}> {
  const parent = await findParentByEmail(email.trim().toLowerCase());
  if (!parent) {
    return { success: false, error: 'Account not found.' };
  }

  if (!parent.isLocked) {
    return { success: false, error: 'Account is not currently scheduled for deletion.' };
  }

  if (parent.anonymizedAt) {
    return { success: false, error: 'This account has already been permanently purged and cannot be restored.' };
  }

  const passwordValid = await verifyPassword(passwordConfirmation.trim(), parent.passwordHash);
  if (!passwordValid) {
    return { success: false, error: 'Invalid password.' };
  }

  await cancelParentAccountDeletion(parent.id);

  logEvent({
    level: 'info',
    event: 'parent_account_deletion_cancelled',
    actorType: 'parent',
    actorId: parent.id,
    outcome: 'success',
  });

  return { success: true };
}
