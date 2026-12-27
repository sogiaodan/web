import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  ADMIN_INTERNAL_PREFIX,
  ADMIN_SESSION_COOKIE,
  ADMIN_PATHS,
  adminHostFor,
  isAdminHost,
  toInternalAdminPath,
  toPublicAdminPath,
} from '@/lib/admin-host';

// Routes that do not require authentication
const PUBLIC_ROUTES = ['/', '/register'];
const AUTH_ROUTES = ['/login', '/forgot-password', '/reset-password'];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // API routes or static files don't need this middleware interception usually,
  // but just in case, let's ignore _next and api routes.
  // ── STATIC ASSET PROTECTION ──────────────────────────────────────────
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.startsWith('/images') ||
    pathname.startsWith('/brand') || // manifest and icons
    pathname === '/sw.js' || // service worker: browsers refuse to register one behind a redirect
    pathname.endsWith('.json') ||
    pathname.endsWith('.png') ||
    pathname.endsWith('.ico')
  ) {
    return NextResponse.next();
  }

  // Check for tokens
  const token = request.cookies.get('access_token')?.value;
  const systemToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const host = request.headers.get('host') ?? request.nextUrl.host;

  // ── SYSTEM-ADMIN PORTAL (admin subdomain) ────────────────────────────
  // See src/lib/admin-host.ts. Public URLs are clean (/login, /churches…)
  // and are rewritten to the internal app/super-admin/* routes.
  if (isAdminHost(host)) {
    // Old-style /super-admin/* links → clean path on the same host
    if (pathname === ADMIN_INTERNAL_PREFIX || pathname.startsWith(`${ADMIN_INTERNAL_PREFIX}/`)) {
      const url = request.nextUrl.clone();
      url.pathname = toPublicAdminPath(pathname);
      return NextResponse.redirect(url);
    }

    /*
       Only redirect *to* login when there is no token. We deliberately do not
       auto-redirect from /login to the dashboard when a token exists, to
       avoid loops if the token in the cookie is invalid (e.g. after a DB
       reset); the client-side provider handles "already logged in".
    */
    if (!systemToken && pathname !== ADMIN_PATHS.login) {
      const url = request.nextUrl.clone();
      url.pathname = ADMIN_PATHS.login;
      url.search = '';
      return NextResponse.redirect(url);
    }

    const target = request.nextUrl.clone();
    target.pathname = toInternalAdminPath(pathname);
    return NextResponse.rewrite(target);
  }

  // The portal is not served on app hosts: send /super-admin/* to the admin
  // host, or 404 where there is none (e.g. Vercel preview URLs).
  if (pathname === ADMIN_INTERNAL_PREFIX || pathname.startsWith(`${ADMIN_INTERNAL_PREFIX}/`)) {
    const adminHost = adminHostFor(host);
    if (!adminHost) {
      return new NextResponse('Not Found', { status: 404 });
    }
    const url = request.nextUrl.clone();
    url.host = adminHost;
    url.pathname = toPublicAdminPath(pathname);
    return NextResponse.redirect(url);
  }

  // ── REGULAR USER PROTECTION ──────────────────────────────────────────
  const isAuthRoute = AUTH_ROUTES.includes(pathname);
  const isPublicRoute = PUBLIC_ROUTES.includes(pathname) || isAuthRoute;

  if (isAuthRoute) {
    return NextResponse.next();
  }

  if (!token && !isPublicRoute) {
    const url = new URL('/login', request.url);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Apply middleware to all routes except absolute statics
  matcher: ['/((?!api|monitoring|_next/static|_next/image|favicon.ico|manifest.json|robots.txt).*)'],
};
