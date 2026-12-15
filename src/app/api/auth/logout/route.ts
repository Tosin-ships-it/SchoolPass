import { NextRequest, NextResponse } from 'next/server';
import { logout, SESSION_COOKIE_NAME } from '@/lib/auth';

export async function POST(request: NextRequest | Request) {
  let sessionCookie: string | undefined;

  // 1. Extract from NextRequest cookies helper if available
  if ('cookies' in request && typeof request.cookies?.get === 'function') {
    sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  }

  // 2. Fall back to parsing raw Cookie header
  if (!sessionCookie) {
    const cookieHeader = request.headers.get('cookie') || '';
    const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE_NAME}=([^;]+)`));
    if (match) {
      sessionCookie = decodeURIComponent(match[1]);
    }
  }

  const result = await logout(sessionCookie);

  const acceptHeader = request.headers.get('accept') || '';
  const isJsonRequest = acceptHeader.includes('application/json') && !acceptHeader.includes('text/html');

  // Programmatic/API clients receive JSON response
  if (isJsonRequest) {
    const jsonResponse = NextResponse.json(
      result.success
        ? { success: true, message: 'Signed out successfully.' }
        : { success: false, error: result.error || 'Failed to sign out.' },
      { status: result.success ? 200 : 500 }
    );
    jsonResponse.cookies.delete(SESSION_COOKIE_NAME);
    return jsonResponse;
  }

  // Every role signs back in through the single unified sign-in page, so the destination no
  // longer depends on the (server-verified) role of the session that was just terminated.
  const basePath = '/auth?view=login';
  const targetPath = !result.success ? `${basePath}&error=logout_failed` : basePath;

  const redirectResponse = NextResponse.redirect(new URL(targetPath, request.url), 303);
  redirectResponse.cookies.delete(SESSION_COOKIE_NAME);
  return redirectResponse;
}
