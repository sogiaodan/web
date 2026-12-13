import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.2, // 20% for performance monitoring
  debug: false,
  enabled: process.env.NODE_ENV === 'production',
  sendDefaultPii: false, // never send IPs, cookies or other default PII
});
