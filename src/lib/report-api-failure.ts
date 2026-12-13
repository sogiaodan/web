import { stripQuery } from './utils';

/**
 * Gateway / edge statuses that mean "the API could not be reached"
 * (server asleep, restarting during a deploy, tunnel down), not a bug in our
 * code: 502/503 and Cloudflare's 52x/530 origin errors.
 *
 * Timeouts are deliberately NOT included: 504 (gateway timeout) and 524
 * (Cloudflare: origin took > 100s) mean the API received the request but was
 * too slow, which usually points to a slow endpoint (a real bug). They stay
 * error-level and grouped per endpoint so the slow endpoint is visible.
 */
const API_UNREACHABLE_STATUSES = new Set([502, 503, 520, 521, 522, 523, 525, 526, 527, 530]);

type ApiClientSource = 'api-client' | 'auth-api' | 'system-admin-api';

/**
 * Best-effort report of a 5xx API response to Sentry.
 *
 * Only operational metadata is sent: request/response bodies and query strings
 * can hold PII (parishioner records, search terms, credentials) and must never
 * reach Sentry.
 *
 * "API unreachable" statuses are grouped into a single warning-level issue
 * (fingerprint `api-unreachable`) instead of one error issue per endpoint, so
 * an outage does not flood Sentry (and the GitHub-issue alert) with duplicates.
 */
export function reportApiFailure(
  source: ApiClientSource,
  status: number,
  endpoint: string,
  method: string,
): void {
  const path = stripQuery(endpoint);

  import('@sentry/nextjs')
    .then((Sentry) => {
      Sentry.withScope((scope) => {
        scope.setTag('endpoint', path);
        scope.setTag('method', method);
        scope.setTag('status', String(status));
        scope.setTag('api_client', source);

        if (API_UNREACHABLE_STATUSES.has(status)) {
          scope.setLevel('warning');
          scope.setFingerprint(['api-unreachable']);
          Sentry.captureMessage(`API unreachable (HTTP ${status})`);
          return;
        }

        const message =
          source === 'api-client'
            ? `API Error ${status} on ${path}`
            : `[${source}] HTTP ${status} on ${path}`;
        Sentry.captureException(new Error(message));
      });
    })
    .catch(() => {
      // Best-effort error reporting: ignore failures to load Sentry (e.g. adblockers)
    });
}
