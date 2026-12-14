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
    const { studentId, code, method } = body;

    if (!studentId || typeof studentId !== 'string') {
      return Response.json(
        { success: false, error: 'studentId is required.' },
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

    const result = await confirmStudentArrival({
      parentId: session.userId,
      studentId: studentId.trim(),
      code: code.trim(),
      method: arrivalMethod,
    });

    return Response.json(result, { status: result.status });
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
