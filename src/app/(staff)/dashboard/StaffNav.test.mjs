import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { getInitials } from '../../(parent)/components/account.ts';

describe('SchoolPass Admin & Staff Navigation Bar & Account Dropdown', () => {
  it('computes administrator actual initials accurately via shared helper', () => {
    assert.equal(getInitials('Folake Davies', 'folake@school.ng'), 'FD');
    assert.equal(getInitials('Adewale', 'adewale@school.ng'), 'AD');
    assert.equal(getInitials('', 'admin@school.ng'), 'A');
  });

  it('Admin navigation contains the exact 5 required links without Gate Arrival Codes or Settings', async () => {
    const navSource = await fs.readFile(
      path.resolve('src/app/(staff)/dashboard/StaffNav.tsx'),
      'utf8'
    );

    assert.ok(navSource.includes("label: 'Dashboard'"));
    assert.ok(navSource.includes("href: '/dashboard'"));
    assert.ok(navSource.includes("label: 'Student Intake'"));
    assert.ok(navSource.includes("href: '/students'"));
    assert.ok(navSource.includes("label: 'Guardian Links'"));
    assert.ok(navSource.includes("href: '/guardian-links'"));
    assert.ok(navSource.includes("'Fee Management'"));
    assert.ok(navSource.includes("'Fee Lookup'"));
    assert.ok(navSource.includes("href: '/payments'"));
    assert.ok(navSource.includes("label: 'Attendance'"));
    assert.ok(navSource.includes("href: '/attendance'"));
    assert.ok(
      !navSource.includes('Fee Directory'),
      'Front Desk nav label must use Fee Lookup instead of Fee Directory'
    );

    assert.ok(
      !navSource.includes('/arrival-code'),
      'StaffNav must not include Gate Arrival Codes as a separate navigation link'
    );
    const destinationsSlice = navSource.slice(
      navSource.indexOf('export function getStaffNavDestinations'),
      navSource.indexOf('export function StaffNav(')
    );
    assert.ok(
      !destinationsSlice.includes('/settings'),
      'StaffNav primary destinations must not expose Settings outside the account menu'
    );
  });

  it('StaffAccountDropdown keeps Settings (admin only) and Sign Out inside the avatar dropdown', async () => {
    const dropdownSource = await fs.readFile(
      path.resolve('src/app/(staff)/dashboard/StaffAccountDropdown.tsx'),
      'utf8'
    );

    assert.ok(dropdownSource.includes('href="/settings"'));
    assert.ok(dropdownSource.includes('isAdmin &&'));
    assert.ok(dropdownSource.includes('/api/auth/logout'));
    assert.ok(dropdownSource.includes('Sign Out'));

    // Must not duplicate primary nav links
    assert.ok(!dropdownSource.includes('href="/students"'));
    assert.ok(!dropdownSource.includes('href="/guardian-links"'));
    assert.ok(!dropdownSource.includes('href="/payments"'));
    assert.ok(!dropdownSource.includes('href="/attendance"'));
  });

  it('Attendance page provides direct access to Gate Arrival Codes (/arrival-code?from=attendance)', async () => {
    const attendanceSource = await fs.readFile(
      path.resolve('src/app/(staff)/attendance/page.tsx'),
      'utf8'
    );
    assert.ok(
      attendanceSource.includes('href="/arrival-code?from=attendance"'),
      'Attendance interface must provide access to the attendance Gate Arrival Codes flow'
    );

    const arrivalManagerSource = await fs.readFile(
      path.resolve('src/app/(staff)/arrival-code/ArrivalCodeManager.tsx'),
      'utf8'
    );
    assert.ok(
      arrivalManagerSource.includes("href={isAttendanceFlow ? '/attendance' : '/dashboard'}"),
      'ArrivalCodeManager must link back to /attendance when opened from attendance and /dashboard from dashboard'
    );
    assert.ok(
      arrivalManagerSource.includes("isAttendanceFlow ? 'Attendance' : 'Dashboard'"),
      'ArrivalCodeManager back link must say Attendance in the attendance flow'
    );
  });
});
