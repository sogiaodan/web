import * as Sentry from '@sentry/nextjs';

// Next.js 16 + @sentry/nextjs 10: server/edge SDKs are only initialised from here.
// Without this file, sentry.server.config.ts / sentry.edge.config.ts are never loaded.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('../sentry.server.config');
  }
  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('../sentry.edge.config');
  }
}

// Report errors thrown while rendering Server Components / route handlers.
export const onRequestError = Sentry.captureRequestError;
