'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import {
  assertAdminSession,
  createStaffAccount,
  setStaffFrontDeskPermission,
} from '@/lib/auth';
import { hashPassword, validatePasswordStrengthAsync } from '@/lib/auth/crypto';
import { deleteAllUserSessions, updateStaffPassword } from '@/lib/auth/store';
import { logEvent } from '@/lib/logging';

export interface StaffAccountActionResult {
  success: boolean;
  error?: string;
  staffId?: string;
}

export async function createStaffAccountAction(input: {
  name: string;
  email: string;
  password: string;
  role: 'STAFF' | 'ADMIN';
  isFrontDesk: boolean;
}): Promise<StaffAccountActionResult> {
  const adminCheck = await assertAdminSession();
  if (!adminCheck.authorized || !adminCheck.session) {
    return { success: false, error: adminCheck.error || 'Admin access required.' };
  }

  const created = await createStaffAccount({
    name: input.name,
    email: input.email,
    password: input.password,
    role: input.role,
  });

  if (!created.success || !created.staffId) {
    return { success: false, error: created.error || 'Unable to create staff account.' };
  }

  if (input.role === 'STAFF' && input.isFrontDesk) {
    await setStaffFrontDeskPermission(created.staffId, true);
  }

  logEvent({
    level: 'info',
    event: 'admin_staff_account_created',
    actorType: 'admin',
    actorId: adminCheck.session.userId,
    entityType: 'StaffUser',
    entityId: created.staffId,
    outcome: 'success',
  });

  revalidatePath('/staff-accounts');
  revalidatePath('/students');
  return { success: true, staffId: created.staffId };
}

export async function updateStaffAccountAccessAction(input: {
  staffId: string;
  role: 'STAFF' | 'ADMIN';
  isFrontDesk: boolean;
}): Promise<StaffAccountActionResult> {
  const adminCheck = await assertAdminSession();
  if (!adminCheck.authorized || !adminCheck.session) {
    return { success: false, error: adminCheck.error || 'Admin access required.' };
  }

  if (adminCheck.session.userId === input.staffId && input.role !== 'ADMIN') {
    return {
      success: false,
      error: 'You cannot remove your own Admin role.',
    };
  }

  try {
    await prisma.staffUser.update({
      where: { id: input.staffId },
      data: {
        role: input.role,
        isFrontDesk: input.role === 'ADMIN' ? false : input.isFrontDesk,
      },
    });

    logEvent({
      level: 'info',
      event: 'admin_staff_account_updated',
      actorType: 'admin',
      actorId: adminCheck.session.userId,
      entityType: 'StaffUser',
      entityId: input.staffId,
      outcome: 'success',
    });

    revalidatePath('/staff-accounts');
    revalidatePath('/students');
    revalidatePath('/dashboard');
    return { success: true, staffId: input.staffId };
  } catch {
    return { success: false, error: 'Unable to update staff account.' };
  }
}

export async function resetStaffPasswordAction(input: {
  staffId: string;
  newPassword: string;
}): Promise<StaffAccountActionResult> {
  const adminCheck = await assertAdminSession();
  if (!adminCheck.authorized || !adminCheck.session) {
    return { success: false, error: adminCheck.error || 'Admin access required.' };
  }

  const trimmedPassword = input.newPassword.trim();
  const strength = await validatePasswordStrengthAsync(trimmedPassword);
  if (!strength.valid) {
    return {
      success: false,
      error: strength.reason || strength.error || 'Password does not meet requirements.',
    };
  }

  try {
    const newHash = await hashPassword(trimmedPassword);
    await updateStaffPassword(input.staffId, newHash);
    await deleteAllUserSessions(input.staffId);

    logEvent({
      level: 'info',
      event: 'admin_staff_password_reset',
      actorType: 'admin',
      actorId: adminCheck.session.userId,
      entityType: 'StaffUser',
      entityId: input.staffId,
      outcome: 'success',
    });

    revalidatePath('/staff-accounts');
    return { success: true, staffId: input.staffId };
  } catch {
    return { success: false, error: 'Unable to reset password.' };
  }
}

export async function revokeStaffSessionsAction(
  staffId: string
): Promise<StaffAccountActionResult> {
  const adminCheck = await assertAdminSession();
  if (!adminCheck.authorized || !adminCheck.session) {
    return { success: false, error: adminCheck.error || 'Admin access required.' };
  }

  if (adminCheck.session.userId === staffId) {
    return {
      success: false,
      error: 'Use Sign Out from your account menu to end your own session.',
    };
  }

  try {
    await deleteAllUserSessions(staffId);
    logEvent({
      level: 'info',
      event: 'admin_staff_sessions_revoked',
      actorType: 'admin',
      actorId: adminCheck.session.userId,
      entityType: 'StaffUser',
      entityId: staffId,
      outcome: 'success',
    });
    return { success: true, staffId };
  } catch {
    return { success: false, error: 'Unable to revoke active sessions.' };
  }
}

export async function deleteStaffAccountAction(
  staffId: string
): Promise<StaffAccountActionResult> {
  const adminCheck = await assertAdminSession();
  if (!adminCheck.authorized || !adminCheck.session) {
    return { success: false, error: adminCheck.error || 'Admin access required.' };
  }

  if (adminCheck.session.userId === staffId) {
    return { success: false, error: 'You cannot delete your own Admin account.' };
  }

  try {
    await deleteAllUserSessions(staffId);
    await prisma.staffUser.delete({ where: { id: staffId } });

    logEvent({
      level: 'info',
      event: 'admin_staff_account_deleted',
      actorType: 'admin',
      actorId: adminCheck.session.userId,
      entityType: 'StaffUser',
      entityId: staffId,
      outcome: 'success',
    });

    revalidatePath('/staff-accounts');
    revalidatePath('/students');
    return { success: true, staffId };
  } catch {
    return {
      success: false,
      error:
        'Cannot delete an account with linked attendance, fee, or student-intake records. Revoke sessions or reset password instead.',
    };
  }
}
