import 'server-only';
import { getSession } from '@/lib/auth';
import { confirmStudentArrival } from '../checkinService';

/**
 * POST /api/arrival/confirm
 * Validates a submitted QR or manual arrival code and creates ArrivalConfirmation
 * and AttendanceRecord (PRESENT, source: PARENT_CONFIRMATION).
 */
export async function handleConfirmArrival(req: Request): Promise<Response> {
  try {
    const session = await getSession();
    if (!session || session.role !== 'parent') {
      return Response.json(
        { success: false, error: 'Authentication required. Parent access only.' },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { studentId, studentIds, code, method } = body;

    const targetStudentIds: string[] = Array.isArray(studentIds)
      ? Array.from(
          new Set(
            studentIds
              .filter((id): id is string => typeof id === 'string')
              .map((id) => id.trim())
              .filter(Boolean)
          )
        )
      : typeof studentId === 'string' && studentId.trim()
        ? [studentId.trim()]
        : [];

    if (targetStudentIds.length === 0) {
      return Response.json(
        { success: false, error: 'studentId or studentIds is required.' },
        { status: 400 }
      );
    }

    if (!code || typeof code !== 'string') {
      return Response.json(
        { success: false, error: 'Arrival code is required.' },
        { status: 400 }
      );
    }

    const arrivalMethod: 'QR' | 'MANUAL_CODE' =
      method === 'MANUAL_CODE' ? 'MANUAL_CODE' : 'QR';

    if (targetStudentIds.length === 1) {
      const result = await confirmStudentArrival({
        parentId: session.userId,
        studentId: targetStudentIds[0],
        code: code.trim(),
        method: arrivalMethod,
      });

      return Response.json(result, { status: result.status });
    }

    // Batch arrival confirmation for multiple linked wards
    const cleanCode = code.trim();
    const results: Array<{
      studentId: string;
      success: boolean;
      status: number;
      isAlreadyConfirmed?: boolean;
      arrival?: unknown;
      error?: string;
    }> = [];

    for (let i = 0; i < targetStudentIds.length; i++) {
      const sid = targetStudentIds[i];
      const res = await confirmStudentArrival({
        parentId: session.userId,
        studentId: sid,
        code: cleanCode,
        method: arrivalMethod,
      });

      results.push({
        studentId: sid,
        success: res.success,
        status: res.status,
        isAlreadyConfirmed: res.isAlreadyConfirmed,
        arrival: res.arrival,
        error: res.error,
      });

      // Stop immediately on code/window/day/rate-limit errors so invalid attempts are not multiplied
      if (i === 0 && !res.success && (res.status === 400 || res.status === 429)) {
        return Response.json(res, { status: res.status });
      }
    }

    const succeeded = results.filter((r) => r.success);
    if (succeeded.length === 0) {
      const firstError = results[0];
      return Response.json(
        {
          success: false,
          error: firstError?.error || 'Unable to confirm arrival for selected students.',
          results,
        },
        { status: firstError?.status || 400 }
      );
    }

    const newlyConfirmedCount = succeeded.filter((r) => !r.isAlreadyConfirmed).length;
    const alreadyConfirmedCount = succeeded.filter((r) => r.isAlreadyConfirmed).length;
    const failedCount = results.length - succeeded.length;

    return Response.json(
      {
        success: true,
        batch: true,
        confirmedCount: newlyConfirmedCount,
        alreadyConfirmedCount,
        failedCount,
        arrival: succeeded[0].arrival,
        results,
        message:
          newlyConfirmedCount > 0
            ? `Arrival confirmed for ${newlyConfirmedCount} ward${newlyConfirmedCount === 1 ? '' : 's'}${alreadyConfirmedCount > 0 ? ` (${alreadyConfirmedCount} already confirmed earlier)` : ''}.`
            : `All ${alreadyConfirmedCount} selected wards were already confirmed today.`,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'Internal server error while confirming arrival.';
    return Response.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
