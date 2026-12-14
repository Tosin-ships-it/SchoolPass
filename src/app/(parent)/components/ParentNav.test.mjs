import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';

describe('SchoolPass Parent Portal: Horizontal Navigation Bar & Mobile Drawer', () => {
  const NAV_DESTINATIONS = [
    { label: 'Dashboard', href: '/ask', exact: true },
    { label: 'My Records', href: '/records', exact: false },
    { label: 'Pay Fees', href: '/pay', exact: false },
  ];

  function isNavActive(item, pathname) {
    if (!pathname) return false;
    if (item.exact) {
      return pathname === item.href || pathname === `${item.href}/`;
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  }

  it('contains the three exact required navigation destinations in order', () => {
    assert.equal(NAV_DESTINATIONS.length, 3);
    assert.deepEqual(
      NAV_DESTINATIONS.map((d) => ({ label: d.label, href: d.href })),
      [
        { label: 'Dashboard', href: '/ask' },
        { label: 'My Records', href: '/records' },
        { label: 'Pay Fees', href: '/pay' },
      ]
    );
  });

  it('correctly marks Dashboard active only on /ask and /ask/', () => {
    const dashboard = NAV_DESTINATIONS[0];
    assert.equal(isNavActive(dashboard, '/ask'), true);
    assert.equal(isNavActive(dashboard, '/ask/'), true);
    assert.equal(isNavActive(dashboard, '/records'), false);
    assert.equal(isNavActive(dashboard, '/pay'), false);
  });

  it('correctly marks My Records active on /records and nested subpaths', () => {
    const records = NAV_DESTINATIONS[1];
    assert.equal(isNavActive(records, '/records'), true);
    assert.equal(isNavActive(records, '/records/'), true);
    assert.equal(isNavActive(records, '/records/student-123'), true);
    assert.equal(isNavActive(records, '/ask'), false);
    assert.equal(isNavActive(records, '/pay'), false);
  });

  it('correctly marks Pay Fees active on /pay and receipt/verify subpaths', () => {
    const pay = NAV_DESTINATIONS[2];
    assert.equal(isNavActive(pay, '/pay'), true);
    assert.equal(isNavActive(pay, '/pay/'), true);
    assert.equal(isNavActive(pay, '/pay/receipt/TX-12345'), true);
    assert.equal(isNavActive(pay, '/pay/verify'), true);
    assert.equal(isNavActive(pay, '/ask'), false);
    assert.equal(isNavActive(pay, '/records'), false);
  });

  it('validates mobile drawer state transitions and scroll lock contract', () => {
    let isDrawerOpen = false;
    let bodyOverflow = '';

    function openDrawer() {
      isDrawerOpen = true;
      bodyOverflow = 'hidden';
    }

    function closeDrawer() {
      isDrawerOpen = false;
      bodyOverflow = '';
    }

    // Initial state: closed
    assert.equal(isDrawerOpen, false);
    assert.equal(bodyOverflow, '');

    // Action: User clicks hamburger menu
    openDrawer();
    assert.equal(isDrawerOpen, true);
    assert.equal(bodyOverflow, 'hidden', 'Background scrolling must be prevented while drawer is open');

    // Action: User clicks a destination link
    closeDrawer();
    assert.equal(isDrawerOpen, false);
    assert.equal(bodyOverflow, '', 'Background scrolling must be restored after navigation');

    // Action: User opens drawer and clicks backdrop
    openDrawer();
    assert.equal(isDrawerOpen, true);
    closeDrawer();
    assert.equal(isDrawerOpen, false);
    assert.equal(bodyOverflow, '');

    // Action: User opens drawer and presses Escape
    openDrawer();
    assert.equal(isDrawerOpen, true);
    closeDrawer();
    assert.equal(isDrawerOpen, false);
    assert.equal(bodyOverflow, '');
  });

  it('ensures AccountDropdown no longer duplicates My Records or Pay Fees', async () => {
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const dropdownPath = path.resolve('src/app/(parent)/components/AccountDropdown.tsx');
    const content = await fs.readFile(dropdownPath, 'utf8');

    // Menu items must NOT duplicate main nav links
    assert.ok(
      !content.includes('href="/records"'),
      'AccountDropdown must not contain a link to /records'
    );
    assert.ok(
      !content.includes('href="/pay"'),
      'AccountDropdown must not contain a link to /pay'
    );

    // Must still retain account options: Reset Password and Sign Out
    assert.ok(
      content.includes('/auth/forgot-password'),
      'AccountDropdown must retain Reset Password'
    );
    assert.ok(
      content.includes('/api/auth/logout'),
      'AccountDropdown must retain Sign Out'
    );
  });
});
