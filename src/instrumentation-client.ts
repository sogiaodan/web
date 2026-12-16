import * as Sentry from '@sentry/nextjs';
import { SENTRY_DATA_COLLECTION } from './lib/sentry-data-collection';

// Browser SDK init. Next.js 16 (Turbopack) loads this file before the app becomes
// interactive; the old sentry.client.config.ts is not picked up anymore.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.2, // 20% for performance monitoring
  debug: false,
  enabled: process.env.NODE_ENV === 'production',
  // Never IPs, cookies, bodies or query params: this app holds parishioner records.
  dataCollection: SENTRY_DATA_COLLECTION,
  replaysSessionSampleRate: 0, // Disable recording for normal sessions to save quota
  replaysOnErrorSampleRate: 0.2, // Record 20% of sessions with errors
  integrations: [
    Sentry.replayIntegration({
      // Replays must never contain readable personal data
      maskAllText: true,
      maskAllInputs: true,
      blockAllMedia: true,
    }),
  ],
});

// Instrument client-side navigations for performance tracing.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
