export const UNIFIED_LOGIN_PATH = '/auth?view=login';

export const PARENT_ROUTE_PREFIXES = [
  '/ask',
  '/records',
  '/arrival',
  '/pay',
  '/office',
] as const;

export const STAFF_ROUTE_PREFIXES = [
  '/dashboard',
  '/info',
  '/attendance',
  '/arrival-code',
  '/payments',
  '/reports',
  '/settings',
  '/staff-accounts',
  '/guardian-links',
  '/students',
] as const;

export type AuthenticatedRole = 'parent' | 'staff' | 'admin';

export function matchesRoutePrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function buildUnifiedLoginUrl(returnUrl?: string | null, reason?: string | null): string {
  const params = new URLSearchParams();
  params.set('view', 'login');
  if (returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//') && !returnUrl.includes('\\')) {
    params.set('returnUrl', returnUrl);
  }
  if (reason && reason.trim()) {
    params.set('reason', reason.trim());
  }
  return `/auth?${params.toString()}`;
}

export function getDefaultDashboardForRole(role: AuthenticatedRole): string {
  return role === 'parent' ? '/ask' : '/dashboard';
}

/**
 * Validates a returnUrl against permitted routes for the server-resolved role.
 * Rejects open redirects, protocol-relative URLs, backslashes, and cross-role routes.
 */
export function resolvePostLoginRedirect(
  returnUrl: string | undefined | null,
  role: AuthenticatedRole
): string {
  const fallback = getDefaultDashboardForRole(role);
  if (!returnUrl || typeof returnUrl !== 'string') {
    return fallback;
  }

  const trimmed = returnUrl.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    trimmed.includes('\\') ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return fallback;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed, 'https://schoolpass.local');
  } catch {
    return fallback;
  }

  if (parsed.origin !== 'https://schoolpass.local') {
    return fallback;
  }

  const allowedPrefixes: readonly string[] =
    role === 'parent' ? PARENT_ROUTE_PREFIXES : STAFF_ROUTE_PREFIXES;

  const isAllowed = allowedPrefixes.some((prefix) => matchesRoutePrefix(parsed.pathname, prefix));
  if (!isAllowed) {
    return fallback;
  }

  return `${parsed.pathname}${parsed.search}`;
}
