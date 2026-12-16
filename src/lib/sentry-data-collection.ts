import type { ExhaustiveDataCollection } from '@sentry/nextjs';

/**
 * What the Sentry SDK may collect: as little as possible. This app holds
 * parishioner records (PDPA / healthcare-grade personal data).
 *
 * Since @sentry/nextjs 11, an UNSET `dataCollection` collects everything
 * (user info, cookies, headers, full request/response bodies, query params,
 * DB query data, local variables). v10's `sendDefaultPii: false` is gone.
 *
 * `satisfies ExhaustiveDataCollection` makes the build fail when an SDK update
 * adds a new category, so each new kind of data is decided here first.
 * Shared by the browser, server and edge `Sentry.init` calls.
 */
export const SENTRY_DATA_COLLECTION = {
  userInfo: false, // no user.* (ids are set explicitly where needed)
  cookies: false,
  // only harmless technical headers (no cookie / authorization / referer)
  httpHeaders: { request: { allow: ['user-agent', 'content-type'] }, response: { allow: ['content-type'] } },
  httpBodies: [], // never request/response bodies: they carry parishioner records
  urlQueryParams: false, // search terms are names
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false, // local variables can hold personal data
  frameContextLines: 5, // source code lines around a frame: our code, not user data
} satisfies ExhaustiveDataCollection;
