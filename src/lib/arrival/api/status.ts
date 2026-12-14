import 'server-only';
import { getSession } from '@/lib/auth';
import { getStudentArrivalStatus } from '../checkinService';

/**
 * GET /api/arrival/status?studentId=...
 * Retrieves today's arrival confirmation status for a student.
 */
export async function handleGetArrivalStatus(req: Request): Promise<Response> {
  try {
    const session = await getSession();
    if (!session || session.role !== 'parent') {
      return Response.json(
        { success: false, error: 'Authentication required. Parent access only.' },
        { status: 401 }
      );
    }

    const url = new URL(req.url);
    const studentId = url.searchParams.get('studentId');

    if (!studentId || typeof studentId !== 'string') {
      return Response.json(
        { success: false, error: 'studentId query parameter is required.' },
        { status: 400 }
      );
    }

    const result = await getStudentArrivalStatus(studentId.trim(), session.userId);

    return Response.json(result, { status: result.status });
  } catch (err: unknown) {
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'Internal server error while fetching arrival status.';
    return Response.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
