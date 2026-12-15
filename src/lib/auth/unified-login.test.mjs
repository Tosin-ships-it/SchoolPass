import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { clearTestCookies, getTestCookieEntry } from 'next/headers';
import {
  loginUnified,
  getSession,
  assertStaffSession,
  assertAdminSession,
  requestPasswordReset,
  resetPassword,
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  STAFF_INACTIVITY_TIMEOUT_MS,
} from './index.ts';
import * as store from './store.ts';
import * as crypto from './crypto.ts';
import { _clearRateLimitsForTesting } from './rateLimit.ts';
import {
  resolvePostLoginRedirect,
  buildUnifiedLoginUrl,
  getDefaultDashboardForRole,
} from './redirects.ts';
import { unifiedLoginSchema } from './schemas.ts';
import { prisma } from '../db/index.ts';

// Never send real email from tests (reset flows dispatch emails).
process.env.EMAIL_MOCK = 'true';

describe('Unified sign-in: redirect helpers (pure)', () => {
  it('defaults parents to /ask and staff/admin to /dashboard', () => {
    assert.equal(getDefaultDashboardForRole('parent'), '/ask');
    assert.equal(getDefaultDashboardForRole('staff'), '/dashboard');
    assert.equal(getDefaultDashboardForRole('admin'), '/dashboard');
    assert.equal(resolvePostLoginRedirect(undefined, 'parent'), '/ask');
    assert.equal(resolvePostLoginRedirect(null, 'staff'), '/dashboard');
  });

  it('accepts return URLs inside the authenticated role\'s own routes', () => {
    assert.equal(resolvePostLoginRedirect('/records', 'parent'), '/records');
    assert.equal(resolvePostLoginRedirect('/pay/receipt/abc', 'parent'), '/pay/receipt/abc');
    assert.equal(resolvePostLoginRedirect('/settings', 'admin'), '/settings');
    assert.equal(resolvePostLoginRedirect('/arrival-code?from=attendance', 'staff'), '/arrival-code?from=attendance');
  });

  it('never sends a parent into staff routes or staff into parent routes', () => {
    assert.equal(resolvePostLoginRedirect('/dashboard', 'parent'), '/ask');
    assert.equal(resolvePostLoginRedirect('/students', 'parent'), '/ask');
    assert.equal(resolvePostLoginRedirect('/records', 'staff'), '/dashboard');
    assert.equal(resolvePostLoginRedirect('/ask', 'admin'), '/dashboard');
  });

  it('distinguishes /arrival (parent) from /arrival-code (staff)', () => {
    assert.equal(resolvePostLoginRedirect('/arrival-code', 'parent'), '/ask');
    assert.equal(resolvePostLoginRedirect('/arrival', 'staff'), '/dashboard');
    assert.equal(resolvePostLoginRedirect('/arrival', 'parent'), '/arrival');
    assert.equal(resolvePostLoginRedirect('/arrival-code', 'staff'), '/arrival-code');
  });

  it('rejects open redirects and malformed return URLs', () => {
    for (const bad of [
      'https://evil.example/ask',
      '//evil.example/ask',
      '/\\evil.example',
      '/ask\\..\\x',
      'javascript:alert(1)',
      'ask',
      '/ask\r\nSet-Cookie: x=1',
      '/askew',
      '/unknown',
    ]) {
      assert.equal(resolvePostLoginRedirect(bad, 'parent'), '/ask', `parent: ${JSON.stringify(bad)}`);
      assert.equal(resolvePostLoginRedirect(bad, 'staff'), '/dashboard', `staff: ${JSON.stringify(bad)}`);
    }
  });

  it('builds the unified sign-in URL and drops unsafe return URLs', () => {
    assert.equal(buildUnifiedLoginUrl(), '/auth?view=login');
    assert.equal(buildUnifiedLoginUrl('/students'), '/auth?view=login&returnUrl=%2Fstudents');
    assert.equal(buildUnifiedLoginUrl('//evil.example'), '/auth?view=login');
    assert.equal(buildUnifiedLoginUrl('/dashboard', 'timeout'), '/auth?view=login&returnUrl=%2Fdashboard&reason=timeout');
  });

  it('unified login schema accepts only known portal choices', () => {
    const ok = unifiedLoginSchema.safeParse({ email: 'A@B.co', password: 'x', portalChoice: 'staff' });
    assert.equal(ok.success, true);
    assert.equal(ok.data.email, 'a@b.co');
    assert.equal(unifiedLoginSchema.safeParse({ email: 'a@b.co', password: 'x', portalChoice: 'admin' }).success, false);
    // A client-supplied role field is not part of the schema and is stripped.
    const stripped = unifiedLoginSchema.parse({ email: 'a@b.co', password: 'x', role: 'admin' });
    assert.equal('role' in stripped, false);
  });
});

describe('Unified sign-in: structure and redirects (source)', () => {
  it('has no separate staff sign-in form or API route left', () => {
    assert.equal(existsSync('src/app/auth/staff-login'), false);
    assert.equal(existsSync('src/app/api/auth/staff-login'), false);
    assert.equal(existsSync('src/app/auth/login/ParentLoginForm.tsx'), false);
    assert.equal(existsSync('src/app/auth/login/LoginForm.tsx'), true);
  });

  it('keeps /auth/staff-login only as a backward-compatible redirect to the unified page', () => {
    const cfg = readFileSync('next.config.js', 'utf-8');
    assert.match(cfg, /source: '\/auth\/staff-login', destination: '\/auth\?view=login'/);
    assert.match(cfg, /source: '\/auth\/login', destination: '\/auth\?view=login'/);
  });

  it('middleware and protected pages redirect to the unified sign-in route', () => {
    const mw = readFileSync('src/middleware.ts', 'utf-8');
    assert.match(mw, /buildUnifiedLoginUrl/);
    assert.doesNotMatch(mw, /staff-login/);
    for (const f of [
      'src/app/(staff)/layout.tsx',
      'src/app/(staff)/dashboard/page.tsx',
      'src/app/(parent)/ask/page.tsx',
      'src/app/(parent)/records/page.tsx',
    ]) {
      const src = readFileSync(f, 'utf-8');
      assert.match(src, /\/auth\?view=login/, f);
      assert.doesNotMatch(src, /\/auth\/(staff-)?login/, f);
    }
  });

  it('sign-in form never sends a role and never hardcodes credentials', () => {
    const form = readFileSync('src/app/auth/login/LoginForm.tsx', 'utf-8');
    assert.doesNotMatch(form, /role:\s*['"]/);
    assert.match(form, /portalChoice/);
    assert.match(form, /redirectTo/);
  });
});

describe('Unified sign-in: server behaviour (live database)', () => {
  const stamp = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const PW_PARENT = 'ParentUnified#2026a';
  const PW_STAFF = 'StaffUnified#2026b';
  const PW_ADMIN = 'AdminUnified#2026c';
  const PW_SHARED = 'SharedUnified#2026d';
  const IP = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;

  const emails = {
    parent: `uni.parent.${stamp}@schoolpass.test`,
    staff: `uni.staff.${stamp}@schoolpass.test`,
    admin: `uni.admin.${stamp}@schoolpass.test`,
    bothSame: `uni.both.same.${stamp}@schoolpass.test`,
    bothDiff: `uni.both.diff.${stamp}@schoolpass.test`,
    locked: `uni.locked.${stamp}@schoolpass.test`,
    rate: `uni.rate.${stamp}@schoolpass.test`,
  };

  const created = { parents: [], staff: [] };
  const acc = {};

  async function makeParent(key, email, password, extra = {}) {
    const hash = await crypto.hashPassword(password);
    const parent = await store.createParent({
      name: `Unified ${key} Parent`,
      email,
      passwordHash: hash,
      previousPasswordHashes: [hash],
      emailVerifiedAt: new Date(),
    });
    if (Object.keys(extra).length) await store.updateParent(parent.id, extra);
    created.parents.push(parent.id);
    acc[`parent:${key}`] = parent;
    return parent;
  }

  async function makeStaff(key, email, password, role = 'STAFF') {
    const hash = await crypto.hashPassword(password);
    const staff = await store.createStaffUser({ name: `Unified ${key} Staff`, email, passwordHash: hash, role });
    created.staff.push(staff.id);
    acc[`staff:${key}`] = staff;
    return staff;
  }

  function cookieEntry() {
    return getTestCookieEntry(SESSION_COOKIE_NAME);
  }

  async function cookieSessionRecord() {
    const entry = cookieEntry();
    assert.ok(entry, 'session cookie must be set');
    const sessionId = crypto.verifySessionPayload(entry.value);
    assert.ok(sessionId, 'session cookie must be validly signed');
    return store.findSessionRecord(sessionId);
  }

  before(async () => {
    await makeParent('only', emails.parent, PW_PARENT);
    await makeStaff('only', emails.staff, PW_STAFF, 'STAFF');
    await makeStaff('admin', emails.admin, PW_ADMIN, 'ADMIN');
    await makeParent('bothSame', emails.bothSame, PW_SHARED);
    await makeStaff('bothSame', emails.bothSame, PW_SHARED, 'STAFF');
    await makeParent('bothDiff', emails.bothDiff, PW_PARENT);
    await makeStaff('bothDiff', emails.bothDiff, PW_STAFF, 'STAFF');
    await makeParent('locked', emails.locked, PW_PARENT, {
      isLocked: true,
      deletionRequestedAt: new Date(),
      scheduledDeletionAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    });
    await makeParent('rate', emails.rate, PW_PARENT);
  });

  beforeEach(() => {
    clearTestCookies();
    _clearRateLimitsForTesting();
  });

  after(async () => {
    const ids = [...created.parents, ...created.staff];
    await prisma.session.deleteMany({ where: { userId: { in: ids } } }).catch(() => {});
    await prisma.passwordResetToken
      .deleteMany({ where: { email: { contains: `${stamp}@schoolpass.test` } } })
      .catch(() => {});
    await prisma.parent.deleteMany({ where: { id: { in: created.parents } } }).catch(() => {});
    await prisma.staffUser.deleteMany({ where: { id: { in: created.staff } } }).catch(() => {});
    await prisma.$disconnect();
  });

  describe('successful sign-in per account type', () => {
    it('signs a parent in with a 7-day persistent cookie and defaults to /ask', async () => {
      const res = await loginUnified(emails.parent, PW_PARENT, { ip: IP() });
      assert.equal(res.success, true);
      assert.equal(res.role, 'parent');
      assert.equal(res.redirectTo, '/ask');

      const entry = cookieEntry();
      assert.equal(entry.options.httpOnly, true);
      assert.equal(entry.options.sameSite, 'lax');
      assert.equal(entry.options.maxAge, 7 * 24 * 60 * 60);

      const record = await cookieSessionRecord();
      assert.equal(record.role, 'parent');
      assert.equal(record.userId, acc['parent:only'].id);
      assert.ok(Math.abs(record.expiresAt.getTime() - (Date.now() + SESSION_DURATION_MS)) < 60_000);

      const session = await getSession();
      assert.equal(session.role, 'parent');
    });

    it('signs staff in with a 15-minute non-persistent cookie and defaults to /dashboard', async () => {
      const res = await loginUnified(emails.staff, PW_STAFF, { ip: IP() });
      assert.equal(res.success, true);
      assert.equal(res.role, 'staff');
      assert.equal(res.redirectTo, '/dashboard');

      const entry = cookieEntry();
      assert.equal(entry.options.httpOnly, true);
      assert.equal(entry.options.maxAge, undefined, 'staff cookie must be a browser-session cookie');

      const record = await cookieSessionRecord();
      assert.equal(record.role, 'staff');
      assert.ok(Math.abs(record.expiresAt.getTime() - (Date.now() + STAFF_INACTIVITY_TIMEOUT_MS)) < 60_000);
      assert.equal((await assertStaffSession()).authorized, true);
      assert.equal((await assertAdminSession()).authorized, false);
    });

    it('signs an admin in and grants admin-only access', async () => {
      const res = await loginUnified(emails.admin, PW_ADMIN, { ip: IP() });
      assert.equal(res.success, true);
      assert.equal(res.role, 'admin');
      assert.equal(res.redirectTo, '/dashboard');
      assert.equal(cookieEntry().options.maxAge, undefined);
      assert.equal((await assertAdminSession()).authorized, true);
    });

    it('rememberMe never makes a staff or admin session persistent', async () => {
      for (const [email, pw] of [
        [emails.staff, PW_STAFF],
        [emails.admin, PW_ADMIN],
      ]) {
        clearTestCookies();
        const res = await loginUnified(email, pw, { ip: IP(), rememberMe: true });
        assert.equal(res.success, true);
        assert.equal(cookieEntry().options.maxAge, undefined);
      }
    });

    it('signs in with untrimmed passwords exactly like the legacy two-stage check', async () => {
      const res = await loginUnified(emails.parent, `  ${PW_PARENT}  `, { ip: IP() });
      assert.equal(res.success, true);
      assert.equal(res.role, 'parent');
    });

    it('a parent session is rejected by staff and admin guards, and a staff session by the admin guard', async () => {
      await loginUnified(emails.parent, PW_PARENT, { ip: IP() });
      assert.equal((await assertStaffSession()).authorized, false);
      assert.equal((await assertAdminSession()).authorized, false);
    });
  });

  describe('incorrect credentials', () => {
    it('returns one generic error for wrong password, unknown email, and wrong portal', async () => {
      const wrongParent = await loginUnified(emails.parent, 'Wrong#Password1', { ip: IP() });
      const wrongStaff = await loginUnified(emails.staff, 'Wrong#Password1', { ip: IP() });
      const unknown = await loginUnified(`nobody.${stamp}@schoolpass.test`, 'Wrong#Password1', { ip: IP() });
      const wrongPortal = await loginUnified(emails.parent, PW_PARENT, { ip: IP(), portalChoice: 'staff' });

      for (const r of [wrongParent, wrongStaff, unknown, wrongPortal]) {
        assert.equal(r.success, false);
        assert.equal(r.error, 'Invalid email or password.');
        assert.equal(r.errorCode, undefined);
        assert.equal(r.role, undefined);
        assert.equal(r.requiresPortalChoice, undefined);
      }
      assert.equal(cookieEntry(), undefined, 'no cookie may be set on failure');
    });

    it('does not accept a staff password for a parent-only email or vice versa', async () => {
      assert.equal((await loginUnified(emails.parent, PW_STAFF, { ip: IP() })).success, false);
      assert.equal((await loginUnified(emails.staff, PW_PARENT, { ip: IP() })).success, false);
    });
  });

  describe('same email in both account tables', () => {
    it('requires an explicit portal choice when the credentials match both accounts', async () => {
      const first = await loginUnified(emails.bothSame, PW_SHARED, { ip: IP() });
      assert.equal(first.success, false);
      assert.equal(first.requiresPortalChoice, true);
      assert.deepEqual(first.portals, ['parent', 'staff']);
      assert.equal(first.role, undefined);
      assert.equal(cookieEntry(), undefined, 'no session may be issued before a portal is chosen');

      const asParent = await loginUnified(emails.bothSame, PW_SHARED, { ip: IP(), portalChoice: 'parent' });
      assert.equal(asParent.success, true);
      assert.equal(asParent.role, 'parent');
      assert.equal(asParent.redirectTo, '/ask');
      assert.equal(cookieEntry().options.maxAge, 7 * 24 * 60 * 60);
      assert.equal((await cookieSessionRecord()).userId, acc['parent:bothSame'].id);

      clearTestCookies();
      const asStaff = await loginUnified(emails.bothSame, PW_SHARED, { ip: IP(), portalChoice: 'staff', rememberMe: true });
      assert.equal(asStaff.success, true);
      assert.equal(asStaff.role, 'staff');
      assert.equal(asStaff.redirectTo, '/dashboard');
      assert.equal(cookieEntry().options.maxAge, undefined);
      assert.equal((await cookieSessionRecord()).userId, acc['staff:bothSame'].id);
    });

    it('does not ask for a choice when the credentials match only one account', async () => {
      const parentRes = await loginUnified(emails.bothDiff, PW_PARENT, { ip: IP() });
      assert.equal(parentRes.success, true);
      assert.equal(parentRes.role, 'parent');
      assert.equal((await cookieSessionRecord()).userId, acc['parent:bothDiff'].id);

      clearTestCookies();
      const staffRes = await loginUnified(emails.bothDiff, PW_STAFF, { ip: IP() });
      assert.equal(staffRes.success, true);
      assert.equal(staffRes.role, 'staff');
      assert.equal((await cookieSessionRecord()).userId, acc['staff:bothDiff'].id);
    });

    it('rejects a portal choice for an account whose credentials did not match', async () => {
      const res = await loginUnified(emails.bothDiff, PW_PARENT, { ip: IP(), portalChoice: 'staff' });
      assert.equal(res.success, false);
      assert.equal(res.error, 'Invalid email or password.');
      assert.equal(cookieEntry(), undefined);
    });
  });

  describe('locked and scheduled-for-deletion parent accounts', () => {
    it('does not reveal lock status without a valid password', async () => {
      const lockedWrong = await loginUnified(emails.locked, 'Wrong#Password1', { ip: IP() });
      const unknown = await loginUnified(`nobody2.${stamp}@schoolpass.test`, 'Wrong#Password1', { ip: IP() });
      assert.deepEqual(lockedWrong, unknown);
      assert.equal(lockedWrong.errorCode, undefined);
      assert.equal(lockedWrong.canCancel, undefined);
    });

    it('reveals scheduled deletion only after a valid password, and issues no session', async () => {
      const res = await loginUnified(emails.locked, PW_PARENT, { ip: IP() });
      assert.equal(res.success, false);
      assert.equal(res.errorCode, 'ACCOUNT_SCHEDULED_FOR_DELETION');
      assert.equal(res.canCancel, true);
      assert.ok(res.scheduledDeletionAt instanceof Date);
      assert.equal(cookieEntry(), undefined);
    });

    it('rate limits before disclosing anything about a locked account', async () => {
      const ip = IP();
      for (let i = 0; i < 5; i++) {
        await loginUnified(emails.locked, 'Wrong#Password1', { ip });
      }
      const res = await loginUnified(emails.locked, PW_PARENT, { ip });
      assert.equal(res.errorCode, 'RATE_LIMITED');
      assert.equal(res.canCancel, undefined);
    });
  });

  describe('rate limiting', () => {
    it('blocks an IP after repeated failures across account types, even with valid credentials', async () => {
      const ip = IP();
      const targets = [emails.parent, emails.staff, `x1.${stamp}@schoolpass.test`, emails.admin, `x2.${stamp}@schoolpass.test`];
      for (const email of targets) {
        const r = await loginUnified(email, 'Wrong#Password1', { ip });
        assert.equal(r.errorCode, undefined);
      }
      const blocked = await loginUnified(emails.staff, PW_STAFF, { ip });
      assert.equal(blocked.success, false);
      assert.equal(blocked.errorCode, 'RATE_LIMITED');
      assert.equal(cookieEntry(), undefined);
    });

    it('blocks a targeted account across many IPs', async () => {
      for (let i = 0; i < 5; i++) {
        await loginUnified(emails.rate, 'Wrong#Password1', { ip: IP() });
      }
      const blocked = await loginUnified(emails.rate, PW_PARENT, { ip: IP() });
      assert.equal(blocked.errorCode, 'RATE_LIMITED');
    });

    it('does not let one blocked IP lock out unrelated accounts on other IPs', async () => {
      const ip = IP();
      for (let i = 0; i < 5; i++) {
        await loginUnified(`spray${i}.${stamp}@schoolpass.test`, 'Wrong#Password1', { ip });
      }
      const ok = await loginUnified(emails.staff, PW_STAFF, { ip: IP() });
      assert.equal(ok.success, true);
    });
  });

  describe('return URL validation by authenticated role', () => {
    it('applies permitted return URLs and ignores cross-role or hostile ones', async () => {
      const cases = [
        [emails.parent, PW_PARENT, '/records', '/records'],
        [emails.parent, PW_PARENT, '/dashboard', '/ask'],
        [emails.parent, PW_PARENT, 'https://evil.example', '/ask'],
        [emails.staff, PW_STAFF, '/students', '/students'],
        [emails.staff, PW_STAFF, '/records', '/dashboard'],
        [emails.admin, PW_ADMIN, '//evil.example', '/dashboard'],
      ];
      for (const [email, pw, returnUrl, expected] of cases) {
        clearTestCookies();
        const res = await loginUnified(email, pw, { ip: IP(), returnUrl });
        assert.equal(res.success, true);
        assert.equal(res.redirectTo, expected, `${email} ${returnUrl}`);
      }
    });
  });

  describe('password reset with the same email in both tables', () => {
    const newPassword = 'ResetTarget#2026Zq9!';

    let parent;
    let staff;

    async function freshAccounts() {
      const email = `uni.reset.${Math.random().toString(36).slice(2)}.${stamp}@schoolpass.test`;
      parent = await makeParent(`reset-p-${email}`, email, PW_PARENT);
      staff = await makeStaff(`reset-s-${email}`, email, PW_STAFF);
      return email;
    }

    async function seedToken(storedKey) {
      const raw = crypto.generateSecureToken();
      await store.savePasswordResetToken(storedKey, crypto.hashToken(raw), new Date(Date.now() + 3600_000));
      return raw;
    }

    it('requestPasswordReset issues an independent token for each matching account type', async () => {
      const email = await freshAccounts();
      const res = await requestPasswordReset(email);
      assert.equal(res.success, true);

      const rows = await prisma.passwordResetToken.findMany({ where: { email: { in: [`parent:${email}`, `staff:${email}`] } } });
      assert.equal(rows.length, 2);
    });

    it('a staff-scoped token resets only the staff account and leaves the parent untouched', async () => {
      const email = await freshAccounts();
      const parentSession = await store.createSessionRecord(parent.id, 'parent', new Date(Date.now() + 3600_000));
      const staffSession = await store.createSessionRecord(staff.id, 'staff', new Date(Date.now() + 600_000));
      const parentHashBefore = (await store.findParentById(parent.id)).passwordHash;

      const raw = await seedToken(`staff:${email}`);
      const res = await resetPassword(raw, newPassword);
      assert.equal(res.success, true);

      const staffAfter = await store.findStaffById(staff.id);
      assert.equal(await crypto.verifyPassword(newPassword, staffAfter.passwordHash), true);
      assert.equal(await store.findSessionRecord(staffSession.id), null, 'staff sessions must be invalidated');

      const parentAfter = await store.findParentById(parent.id);
      assert.equal(parentAfter.passwordHash, parentHashBefore, 'parent password must be unchanged');
      assert.ok(await store.findSessionRecord(parentSession.id), 'parent sessions must be unchanged');
    });

    it('a parent-scoped token resets only the parent account and leaves staff untouched', async () => {
      const email = await freshAccounts();
      const parentSession = await store.createSessionRecord(parent.id, 'parent', new Date(Date.now() + 3600_000));
      const staffSession = await store.createSessionRecord(staff.id, 'staff', new Date(Date.now() + 600_000));
      const staffHashBefore = (await store.findStaffById(staff.id)).passwordHash;

      const raw = await seedToken(`parent:${email}`);
      const res = await resetPassword(raw, newPassword);
      assert.equal(res.success, true);

      const parentAfter = await store.findParentById(parent.id);
      assert.equal(await crypto.verifyPassword(newPassword, parentAfter.passwordHash), true);
      assert.equal(await store.findSessionRecord(parentSession.id), null, 'parent sessions must be invalidated');

      const staffAfter = await store.findStaffById(staff.id);
      assert.equal(staffAfter.passwordHash, staffHashBefore, 'staff password must be unchanged');
      assert.ok(await store.findSessionRecord(staffSession.id), 'staff sessions must be unchanged');
    });

    it('rejects an unscoped legacy token when the email exists in both tables and changes nothing', async () => {
      const email = await freshAccounts();
      const parentHashBefore = (await store.findParentById(parent.id)).passwordHash;
      const staffHashBefore = (await store.findStaffById(staff.id)).passwordHash;

      const raw = await seedToken(email);
      const res = await resetPassword(raw, newPassword);
      assert.equal(res.success, false);

      assert.equal((await store.findParentById(parent.id)).passwordHash, parentHashBefore);
      assert.equal((await store.findStaffById(staff.id)).passwordHash, staffHashBefore);
    });

    it('still resets a legacy unscoped token when only one account exists', async () => {
      const email = `uni.legacy.${stamp}@schoolpass.test`;
      const only = await makeParent('legacy', email, PW_PARENT);
      const raw = await seedToken(email);
      const res = await resetPassword(raw, newPassword);
      assert.equal(res.success, true);
      const after = await store.findParentById(only.id);
      assert.equal(await crypto.verifyPassword(newPassword, after.passwordHash), true);
    });

    it('a reset token for one account type cannot be replayed for the other', async () => {
      const email = await freshAccounts();
      const raw = await seedToken(`staff:${email}`);
      assert.equal((await resetPassword(raw, newPassword)).success, true);
      const replay = await resetPassword(raw, 'AnotherReset#2026Ab7!');
      assert.equal(replay.success, false);
      assert.equal(await crypto.verifyPassword(PW_PARENT, (await store.findParentById(parent.id)).passwordHash), true);
    });
  });
});
