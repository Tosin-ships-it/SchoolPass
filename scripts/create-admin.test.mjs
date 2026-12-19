import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { bootstrapInitialAdmin } from './create-admin.ts';
import { verifyPassword } from '../src/lib/auth/crypto.ts';

function createMockPrisma({ adminCount = 0, existingEmails = [] } = {}) {
  const createdRecords = [];
  return {
    createdRecords,
    staffUser: {
      count: async ({ where }) => (where?.role === 'ADMIN' ? adminCount : 0),
      findUnique: async ({ where }) =>
        existingEmails.includes(where?.email) ? { id: 'cstaff_existing' } : null,
      create: async ({ data }) => {
        const record = { id: 'cadmin_bootstrapped_01', ...data };
        createdRecords.push(record);
        return { id: record.id, email: record.email };
      },
    },
  };
}

describe('SchoolPass P0-6: Initial Admin Bootstrap CLI', () => {
  it('creates the initial ADMIN StaffUser with an Argon2id hashed password when no Admin exists', async () => {
    const prisma = createMockPrisma({ adminCount: 0 });
    const rawSecret = 'Str0ng!AdminPass2026';

    const res = await bootstrapInitialAdmin(
      {
        name: 'Tosin Adesanya',
        email: 'Admin@SchoolPass.ng',
        password: rawSecret,
        confirmPassword: rawSecret,
      },
      { prismaClient: prisma }
    );

    assert.equal(res.success, true);
    assert.equal(res.adminId, 'cadmin_bootstrapped_01');
    assert.equal(res.email, 'admin@schoolpass.ng');
    assert.equal(prisma.createdRecords.length, 1);

    const saved = prisma.createdRecords[0];
    assert.equal(saved.role, 'ADMIN');
    assert.equal(saved.isFrontDesk, false);
    assert.notEqual(saved.passwordHash, rawSecret);
    assert.match(saved.passwordHash, /^\$argon2id\$/);
    assert.equal(await verifyPassword(rawSecret, saved.passwordHash), true);
  });

  it('refuses bootstrap when an Admin account already exists', async () => {
    const prisma = createMockPrisma({ adminCount: 1 });
    const res = await bootstrapInitialAdmin(
      {
        name: 'Second Admin',
        email: 'second@schoolpass.ng',
        password: 'Str0ng!AdminPass2026',
        confirmPassword: 'Str0ng!AdminPass2026',
      },
      { prismaClient: prisma }
    );

    assert.equal(res.success, false);
    assert.match(res.error, /already exists/i);
    assert.equal(prisma.createdRecords.length, 0);
  });

  it('refuses duplicate email in StaffUser', async () => {
    const prisma = createMockPrisma({
      adminCount: 0,
      existingEmails: ['staff@schoolpass.ng'],
    });
    const res = await bootstrapInitialAdmin(
      {
        name: 'Existing Staff',
        email: 'staff@schoolpass.ng',
        password: 'Str0ng!AdminPass2026',
        confirmPassword: 'Str0ng!AdminPass2026',
      },
      { prismaClient: prisma }
    );

    assert.equal(res.success, false);
    assert.match(res.error, /email already exists/i);
    assert.equal(prisma.createdRecords.length, 0);
  });

  it('rejects invalid name, email, weak/mismatched passwords without creating records', async () => {
    const prisma = createMockPrisma({ adminCount: 0 });

    const badName = await bootstrapInitialAdmin(
      {
        name: 'Admin',
        email: 'admin@schoolpass.ng',
        password: 'Str0ng!AdminPass2026',
        confirmPassword: 'Str0ng!AdminPass2026',
      },
      { prismaClient: prisma }
    );
    assert.equal(badName.success, false);

    const badEmail = await bootstrapInitialAdmin(
      {
        name: 'Tosin Adesanya',
        email: 'not-an-email',
        password: 'Str0ng!AdminPass2026',
        confirmPassword: 'Str0ng!AdminPass2026',
      },
      { prismaClient: prisma }
    );
    assert.equal(badEmail.success, false);

    const weakPass = await bootstrapInitialAdmin(
      {
        name: 'Tosin Adesanya',
        email: 'admin@schoolpass.ng',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      },
      { prismaClient: prisma }
    );
    assert.equal(weakPass.success, false);

    const mismatch = await bootstrapInitialAdmin(
      {
        name: 'Tosin Adesanya',
        email: 'admin@schoolpass.ng',
        password: 'Str0ng!AdminPass2026',
        confirmPassword: 'Different!Password2026',
      },
      { prismaClient: prisma }
    );
    assert.equal(mismatch.success, false);
    assert.match(mismatch.error, /do not match/i);
    assert.equal(prisma.createdRecords.length, 0);
  });
});
