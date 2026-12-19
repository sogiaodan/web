/**
 * System-admin portal on its own subdomain
 * ────────────────────────────────────────
 * The portal is served by this same Next.js app, but only on the admin hosts:
 *
 *   sogiaodan.io.vn          → admin.sogiaodan.io.vn
 *   staging.sogiaodan.io.vn  → admin-staging.sogiaodan.io.vn
 *   localhost                → admin.localhost   (dev: http://admin.localhost:3000)
 *
 * Public URLs on an admin host are clean (`/login`, `/churches`, …). src/proxy.ts
 * rewrites them to the internal route folder `app/super-admin/*`, which is
 * never exposed: `/super-admin/*` on the app host redirects to the admin host,
 * and on the admin host redirects to the clean path.
 *
 * Pure functions only — imported by src/proxy.ts, the root layout (server) and
 * client components.
 */

/** App host → its admin host. */
const ADMIN_HOST_BY_APP_HOST: Readonly<Record<string, string>> = {
  'sogiaodan.io.vn': 'admin.sogiaodan.io.vn',
  'staging.sogiaodan.io.vn': 'admin-staging.sogiaodan.io.vn',
  localhost: 'admin.localhost',
};

const ADMIN_HOSTS: ReadonlySet<string> = new Set(Object.values(ADMIN_HOST_BY_APP_HOST));

/**
 * Portal session cookie, set host-only by the API. The `__Host-` prefix makes
 * browsers enforce Secure + Path=/ + no Domain, and stops other subdomains
 * from setting or overwriting it. Keep in sync with
 * api/src/modules/system-admin/system-admin.service.ts (SYSTEM_TOKEN_COOKIE).
 */
export const ADMIN_SESSION_COOKIE = '__Host-system_token';

/** Internal route folder of the portal (app/super-admin). Never shown in URLs. */
export const ADMIN_INTERNAL_PREFIX = '/super-admin';

/** Public paths of the portal on an admin host. */
export const ADMIN_PATHS = {
  home: '/',
  login: '/login',
  churches: '/churches',
  church: (id: string) => `/churches/${encodeURIComponent(id)}`,
  crm: '/crm',
  auditLogs: '/audit-logs',
  notifications: '/notifications',
  storage: '/storage',
  infrastructure: '/infrastructure',
} as const;

/** Strip the port from a Host header / hostname. */
function bareHostname(host: string | null | undefined): string {
  return (host ?? '').split(':')[0].toLowerCase();
}

/** True when the request/page is on an admin host. */
export function isAdminHost(host: string | null | undefined): boolean {
  return ADMIN_HOSTS.has(bareHostname(host));
}

/**
 * Admin host for an app host (keeps the port, for local dev), or null when the
 * app host has no admin portal (e.g. Vercel preview URLs).
 */
export function adminHostFor(host: string | null | undefined): string | null {
  const raw = host ?? '';
  const admin = ADMIN_HOST_BY_APP_HOST[bareHostname(raw)];
  if (!admin) return null;
  const port = raw.includes(':') ? raw.slice(raw.indexOf(':')) : '';
  return admin + port;
}

/** Public admin path → internal route path. `/` → `/super-admin/dashboard`. */
export function toInternalAdminPath(publicPath: string): string {
  if (publicPath === ADMIN_PATHS.login) return `${ADMIN_INTERNAL_PREFIX}/login`;
  if (publicPath === '/' || publicPath === '') return `${ADMIN_INTERNAL_PREFIX}/dashboard`;
  return `${ADMIN_INTERNAL_PREFIX}/dashboard${publicPath}`;
}

/** Internal route path (`/super-admin/...`) → public admin path. */
export function toPublicAdminPath(internalPath: string): string {
  const rest = internalPath.slice(ADMIN_INTERNAL_PREFIX.length); // '', '/login', '/dashboard', '/dashboard/x'
  if (rest === '/login') return ADMIN_PATHS.login;
  if (rest === '' || rest === '/' || rest === '/dashboard' || rest === '/dashboard/') return ADMIN_PATHS.home;
  if (rest.startsWith('/dashboard/')) return rest.slice('/dashboard'.length);
  return rest;
}
