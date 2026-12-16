import * as Sentry from "@sentry/nextjs";
import { SENTRY_DATA_COLLECTION } from "./src/lib/sentry-data-collection";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.2, // 20% for performance monitoring
  debug: false,
  enabled: process.env.NODE_ENV === 'production',
  dataCollection: SENTRY_DATA_COLLECTION, // never IPs, cookies, bodies, query params (see file)
});
