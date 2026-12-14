import 'server-only';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { logEvent } from '@/lib/logging';
import { getOrCreateDailyArrivalCode } from '../checkinService';

async function recordGateCodeFailure(
  actorRole: 'staff' | 'admin',
  actorId: string,
  message: string
): Promise<void> {
  logEvent({
    level: 'error',
    event: 'arrival_code_generation_failed',
    actorType: actorRole,
    actorId,
    entityType: 'ArrivalCode',
    outcome: 'failure',
  });

  try {
    await prisma.schoolSetting.upsert({
      where: { key: 'arrival_code_last_error' },
      create: {
        key: 'arrival_code_last_error',
        value: JSON.stringify({
          timestamp: new Date().toISOString(),
          message,
        }),
      },
      update: {
        value: JSON.stringify({
          timestamp: new Date().toISOString(),
          message,
        }),
      },
    });
  } catch {
    // Non-blocking diagnostic write
  }
}

/**
 * GET /api/arrival/code
 * Staff/Admin endpoint to view today's active daily school arrival code (QR SVG and manual code).
 */
export async function handleGetDailyArrivalCode(req: Request): Promise<Response> {
  let actorRole: 'staff' | 'admin' = 'staff';
  let actorId = 'unknown';

  try {
    const session = await getSession();
    if (!session || (session.role !== 'staff' && session.role !== 'admin')) {
      return Response.json(
        { success: false, error: 'Unauthorized: Staff or Admin role required.' },
        { status: 403 }
      );
    }

    actorRole = session.role === 'admin' ? 'admin' : 'staff';
    actorId = session.userId;

    const codeData = await getOrCreateDailyArrivalCode();

    return Response.json({
      success: true,
      ...codeData,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'Failed to retrieve daily arrival code.';
    await recordGateCodeFailure(actorRole, actorId, message);
    return Response.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/arrival/code
 * Staff/Admin endpoint to regenerate today's daily arrival code.
 */
export async function handleRegenerateDailyArrivalCode(req: Request): Promise<Response> {
  let actorRole: 'staff' | 'admin' = 'staff';
  let actorId = 'unknown';

  try {
    const session = await getSession();
    if (!session || (session.role !== 'staff' && session.role !== 'admin')) {
      return Response.json(
        { success: false, error: 'Unauthorized: Staff or Admin role required.' },
        { status: 403 }
      );
    }

    actorRole = session.role === 'admin' ? 'admin' : 'staff';
    actorId = session.userId;

    const codeData = await getOrCreateDailyArrivalCode({ regenerate: true });

    return Response.json({
      success: true,
      regenerated: true,
      ...codeData,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'Failed to regenerate daily arrival code.';
    await recordGateCodeFailure(actorRole, actorId, message);
    return Response.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
