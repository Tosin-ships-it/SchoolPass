'use server';

import { revalidatePath } from 'next/cache';
import { assertStaffSession } from '@/lib/auth';
import {
  loadAttendanceSheet,
  recordStaffAttendance,
  type AttendanceMarkStatus,
  type AttendanceSheetResult,
} from '@/lib/attendance';
import { ERROR_STRINGS } from '@/lib/errors/strings';

export async function getAttendanceSheetAction(
  dateIso?: string,
  className?: string
): Promise<{ success: boolean; sheet?: AttendanceSheetResult; error?: string }> {
  try {
    const auth = await assertStaffSession();
    if (!auth.authorized || !auth.session) {
      return {
        success: false,
        error: auth.error || 'Unauthorized. Staff privileges required.',
      };
    }

    const sheet = await loadAttendanceSheet({ dateIso, className });
    return { success: true, sheet };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : ERROR_STRINGS.GENERIC_RETRY,
    };
  }
}

export async function markAttendanceAction(input: {
  studentIds: string[];
  dateIso: string;
  status: AttendanceMarkStatus;
}): Promise<{ success: boolean; updatedCount?: number; error?: string }> {
  try {
    const auth = await assertStaffSession();
    if (!auth.authorized || !auth.session) {
      return {
        success: false,
        error: auth.error || 'Unauthorized. Staff privileges required.',
      };
    }

    const actorRole = auth.session.role === 'admin' ? 'admin' : 'staff';
    const result = await recordStaffAttendance({
      studentIds: input.studentIds,
      dateIso: input.dateIso,
      status: input.status,
      staffUserId: auth.session.userId,
      actorRole,
    });

    if (result.success) {
      revalidatePath('/attendance');
      revalidatePath('/dashboard');
    }

    return result;
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : ERROR_STRINGS.GENERIC_RETRY,
    };
  }
}
