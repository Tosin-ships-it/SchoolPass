import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getInitials } from './account.ts';

describe('Account Feature & Initials Avatar Dropdown', () => {
  it('extracts correct initials from full names with first and last name', () => {
    assert.equal(getInitials('John Doe', 'john@example.com'), 'JD');
    assert.equal(getInitials('Chioma Okonjo', 'chioma@example.com'), 'CO');
    assert.equal(getInitials('Amina Maryam Bello', 'amina@example.com'), 'AB');
  });

  it('extracts two characters from single-word names', () => {
    assert.equal(getInitials('Amina', 'amina@example.com'), 'AM');
    assert.equal(getInitials('David', 'david@example.com'), 'DA');
  });

  it('falls back to first letter of email when name is empty or whitespace', () => {
    assert.equal(getInitials('', 'parent@schoolpass.ng'), 'P');
    assert.equal(getInitials('   ', 'admin@schoolpass.ng'), 'A');
    assert.equal(getInitials(undefined, 'kemi@gmail.com'), 'K');
  });

  it('falls back to default "P" when both name and email are missing or empty', () => {
    assert.equal(getInitials('', ''), 'P');
    assert.equal(getInitials(undefined, undefined), 'P');
  });
});
