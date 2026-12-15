import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  PARENT_ROUTE_PREFIXES,
  STAFF_ROUTE_PREFIXES,
  buildUnifiedLoginUrl,
  matchesRoutePrefix,
} from '@/lib/auth/redirects';

const SESSION_COOKIE_NAME = 'schoolpass_session';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  const isProtectedRoute =
    PARENT_ROUTE_PREFIXES.some((prefix) => matchesRoutePrefix(pathname, prefix)) ||
    STAFF_ROUTE_PREFIXES.some((prefix) => matchesRoutePrefix(pathname, prefix));

  // Cookie presence is only a fast pre-check. Role enforcement happens server-side in
  // layouts, pages, route handlers and server actions via getSession().
  if (isProtectedRoute && !sessionCookie) {
    return NextResponse.redirect(new URL(buildUnifiedLoginUrl(pathname), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/ask/:path*',
    '/records/:path*',
    '/arrival/:path*',
    '/pay/:path*',
    '/office/:path*',
    '/dashboard/:path*',
    '/info/:path*',
    '/attendance/:path*',
    '/arrival-code/:path*',
    '/payments/:path*',
    '/reports/:path*',
    '/settings/:path*',
    '/staff-accounts/:path*',
    '/guardian-links/:path*',
    '/students/:path*',
  ],
};
