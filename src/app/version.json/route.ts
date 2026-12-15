/**
 * GET /version.json — the web app version (from package.json, injected at
 * build time via NEXT_PUBLIC_VERSION in next.config.ts).
 *
 * Used by the platform release smoke test to wait until the Vercel preview of
 * a release branch is serving the version under test. Paths ending in `.json`
 * are skipped by src/proxy.ts, so no login is needed. Static on purpose: the
 * value is fixed per deployment.
 */
export const dynamic = 'force-static';

export function GET() {
  return Response.json({ version: process.env.NEXT_PUBLIC_VERSION ?? 'unknown' });
}
