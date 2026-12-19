/**
 * SchoolPass One-Time Initial Admin Bootstrap CLI
 *
 * Usage (interactive TTY required; never pass credentials via CLI args):
 *   node --import ./src/lib/auth/test-loader.mjs --conditions=react-server scripts/create-admin.ts
 *
 * Uses existing Prisma configuration (DATABASE_URL) and SchoolPass Argon2id password hashing.
 */
import { createRequire } from 'node:module';
import readline from 'node:readline';
import { pathToFileURL } from 'node:url';
import { hashPassword } from '../src/lib/auth/crypto.ts';
import { emailSchema, nameSchema, passwordSchema } from '../src/lib/auth/schemas.ts';
import { validatePasswordSync } from '../src/lib/auth/passwordValidation.ts';

const require = createRequire(import.meta.url);

export interface BootstrapAdminInput {
  name: string;
  email: string;
  password: string;
  confirmPassword?: string;
}

export interface BootstrapAdminResult {
  success: boolean;
  adminId?: string;
  email?: string;
  error?: string;
}

export interface BootstrapAdminDeps {
  prismaClient: {
    staffUser: {
      count: (args: { where: { role: 'ADMIN' } }) => Promise<number>;
      findUnique: (args: {
        where: { email: string };
        select: { id: boolean };
      }) => Promise<{ id: string } | null>;
      create: (args: {
        data: {
          name: string;
          email: string;
          passwordHash: string;
          role: 'ADMIN';
          isFrontDesk: boolean;
        };
        select: { id: boolean; email: boolean };
      }) => Promise<{ id: string; email: string }>;
    };
  };
  hashPasswordFn?: (password: string) => Promise<string>;
}

/**
 * Validates inputs, enforces single-bootstrap Admin invariant, hashes the password
 * using SchoolPass's Argon2id hasher, and creates the initial ADMIN StaffUser.
 */
export async function bootstrapInitialAdmin(
  input: BootstrapAdminInput,
  deps: BootstrapAdminDeps
): Promise<BootstrapAdminResult> {
  const nameParsed = nameSchema.safeParse(input.name);
  if (!nameParsed.success) {
    return {
      success: false,
      error: nameParsed.error.issues[0]?.message || 'Invalid Admin name.',
    };
  }

  const emailParsed = emailSchema.safeParse(input.email);
  if (!emailParsed.success) {
    return {
      success: false,
      error: emailParsed.error.issues[0]?.message || 'Invalid Admin email.',
    };
  }

  const passwordParsed = passwordSchema.safeParse(input.password);
  if (!passwordParsed.success) {
    return {
      success: false,
      error: passwordParsed.error.issues[0]?.message || 'Invalid Admin password.',
    };
  }

  if (
    input.confirmPassword !== undefined &&
    passwordParsed.data !== input.confirmPassword.trim()
  ) {
    return {
      success: false,
      error: 'Passwords do not match.',
    };
  }

  const strength = validatePasswordSync(passwordParsed.data);
  if (!strength.valid) {
    return {
      success: false,
      error: strength.error || 'Password does not meet security requirements.',
    };
  }

  const existingAdminCount = await deps.prismaClient.staffUser.count({
    where: { role: 'ADMIN' },
  });
  if (existingAdminCount > 0) {
    return {
      success: false,
      error: 'Refused: an Admin account already exists. Initial bootstrap can only be run once.',
    };
  }

  const existingEmail = await deps.prismaClient.staffUser.findUnique({
    where: { email: emailParsed.data },
    select: { id: true },
  });
  if (existingEmail) {
    return {
      success: false,
      error: 'Refused: a staff account with this email already exists.',
    };
  }

  const hasher = deps.hashPasswordFn ?? hashPassword;
  const passwordHash = await hasher(passwordParsed.data);

  const created = await deps.prismaClient.staffUser.create({
    data: {
      name: nameParsed.data,
      email: emailParsed.data,
      passwordHash,
      role: 'ADMIN',
      isFrontDesk: false,
    },
    select: {
      id: true,
      email: true,
    },
  });

  return {
    success: true,
    adminId: created.id,
    email: created.email,
  };
}

function promptLine(rl: readline.Interface, question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => resolve(answer));
  });
}

function promptHidden(question: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error('Interactive TTY is required for hidden password input.'));
      return;
    }

    process.stdout.write(question);
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    let value = '';
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(Boolean(wasRaw));
          stdin.pause();
          stdin.removeListener('data', onData);
          process.stdout.write('\n');
          resolve(value);
          return;
        }
        if (ch === '\u0003') {
          stdin.setRawMode(Boolean(wasRaw));
          stdin.pause();
          stdin.removeListener('data', onData);
          process.stdout.write('\n');
          reject(new Error('Aborted by user.'));
          return;
        }
        if (ch === '\u007f' || ch === '\b') {
          if (value.length > 0) {
            value = value.slice(0, -1);
          }
        } else {
          value += ch;
        }
      }
    };

    stdin.on('data', onData);
  });
}

async function main(): Promise<void> {
  if (process.argv.slice(2).length > 0) {
    console.error(
      'Error: CLI arguments are not permitted. Run interactively without passing credentials on the command line.'
    );
    process.exit(1);
  }

  if (!process.stdin.isTTY) {
    console.error('Error: An interactive terminal (TTY) is required to run initial Admin bootstrap.');
    process.exit(1);
  }

  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();

  try {
    const existingAdminCount = await prisma.staffUser.count({
      where: { role: 'ADMIN' },
    });
    if (existingAdminCount > 0) {
      console.error(
        'Refused: an Admin account already exists. Initial bootstrap can only be run once.'
      );
      process.exitCode = 1;
      return;
    }

    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    let name = '';
    let email = '';
    try {
      name = await promptLine(rl, 'Admin full name: ');
      email = await promptLine(rl, 'Admin email: ');
    } finally {
      rl.close();
    }

    const password = await promptHidden('Admin password (hidden): ');
    const confirmPassword = await promptHidden('Confirm password (hidden): ');

    const result = await bootstrapInitialAdmin(
      { name, email, password, confirmPassword },
      { prismaClient: prisma }
    );

    if (!result.success) {
      console.error(`Bootstrap failed: ${result.error}`);
      process.exitCode = 1;
      return;
    }

    console.log(`Initial Admin account created successfully (id: ${result.adminId}, email: ${result.email}).`);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected error during Admin bootstrap.';
    console.error(`Bootstrap error: ${message}`);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

const isEntryPoint =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntryPoint) {
  void main();
}
