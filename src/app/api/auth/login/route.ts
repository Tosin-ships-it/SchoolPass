import { loginUnified, extractClientIp } from '@/lib/auth';
import { validateJsonBody } from '@/lib/auth/validation';
import { unifiedLoginSchema } from '@/lib/auth/schemas';

/**
 * POST /api/auth/login
 * Single sign-in endpoint for Parent, Staff and Admin accounts.
 * The account type is determined exclusively on the server from verified credentials;
 * any client-supplied `portalChoice` can only select between accounts whose credentials
 * the server has itself verified, and `returnUrl` is validated against the resolved role.
 */
export async function POST(request: Request) {
  try {
    const validation = await validateJsonBody(request, unifiedLoginSchema);
    if (!validation.success) {
      return validation.response;
    }

    const { email, password, rememberMe, portalChoice, returnUrl } = validation.data;

    const ip = extractClientIp(request);
    const result = await loginUnified(email, password, {
      ip,
      rememberMe,
      portalChoice,
      returnUrl,
    });

    if (result.requiresPortalChoice) {
      return Response.json({
        success: false,
        requiresPortalChoice: true,
        portals: result.portals,
      });
    }

    if (!result.success) {
      return Response.json(
        {
          error: result.error,
          errorCode: result.errorCode,
          canCancel: result.canCancel,
          scheduledDeletionAt: result.scheduledDeletionAt ?? undefined,
        },
        { status: result.errorCode === 'RATE_LIMITED' ? 429 : 401 }
      );
    }

    return Response.json({
      success: true,
      role: result.role,
      redirectTo: result.redirectTo,
      message: 'Signed in successfully.',
    });
  } catch {
    return Response.json(
      { error: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
