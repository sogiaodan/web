@AGENTS.md

# web

Next.js 16 (App Router) + React Query + Tailwind v4 on Vercel. One app serves the parish dashboard, the public landing page and the system-admin portal (on `admin.*` hosts). All user-facing text is Vietnamese; code and comments are English.

## Commands

- `npm run dev`: `next dev` on port 3000 unless `PORT` is set. Set `NEXT_PUBLIC_API_URL` to your local API: the `/api` and `/storage` rewrites fall back to `http://localhost:3000`.
- `npm run lint` · `npm run type-check` (`tsc --noEmit`) · `npm run build` (Sentry source-map upload needs `SENTRY_ORG` / `SENTRY_PROJECT`).
- There are no unit tests in this repo. End-to-end tests live in the platform repo (`npm run test:smoke`, `test:api`).

## Data and auth

- **Browser → API is always same-origin:** call relative `/api/v1/...` through `apiFetch<T>` (`src/lib/api-client.ts`). `next.config.ts` rewrites `/api/*` and `/storage/*` to `NEXT_PUBLIC_API_URL` (fixed at build time). The session cookie `access_token` is HttpOnly, `SameSite=Strict` and host-only, so a cross-origin call has no session.
- `apiFetch` sends cookies, leaves `Content-Type` off for `FormData`, returns `json.data` already unwrapped and throws `ApiError(message, status)`. A 401 dispatches `auth:unauthorized`, which `AuthProvider` handles: don't handle 401 per call.
- Server code uses `apiServerFetch<T>` (`src/lib/api-server.ts`): absolute URL, forwards the cookie string, `no-store`, returns the whole envelope or `null` and never throws. Only the root layout uses it (`/auth/me` → `<AuthProvider initialUser>`).
- Other wrappers: `authApi` (`src/lib/auth-api.ts`), `systemAdminApi` (`src/lib/system-admin-api.ts`, cookie `__Host-system_token`), `SettingsAPI` (`src/lib/api/settings.ts`).
- `src/proxy.ts` (Next 16's middleware) only checks that the cookie exists and redirects to `/login`; real authorization is in the API. Public routes are listed at the top. Static-asset exclusions live in **two** places (the early-return list and `matcher`): update both. It also rewrites the admin host's clean paths to `src/app/super-admin/*`; build admin links with `ADMIN_PATHS` (`src/lib/admin-host.ts`).
- Client redirects belong to `AuthProvider` (it has a loop guard). Don't add `/login` redirects in pages.
- Roles: `ADMIN | EDITOR | VIEWER`; the UI shows edit controls for `ADMIN || EDITOR`. The UI only hides things: the API enforces.
- No `runtime = 'edge'` anywhere.

## Structure

- `page.tsx` is a thin server component: exports `metadata`, awaits only `params` / `searchParams` (Promises), renders `client-page.tsx` or `*Client.tsx`, which does the data fetching.
- Query hooks per feature in `src/app/(dashboard)/dashboard/<feature>/queries/` (`use<Feature>Query.ts` / `use<Feature>Queries.ts` + `use<Feature>Mutations.ts`); shared ones in `src/lib/queries/`. Type them (`useQuery<T, Error>`, `apiFetch<T>`).
- Mutations: `useMutation` + `invalidateQueries({ queryKey: [prefix] })` in `onSuccess`. Query keys are plain arrays with no factory: when you invalidate, check every key that shows the same data (e.g. `['priests']` vs `['priests_dropdown']`).
- QueryClient defaults: `staleTime` 60 s, no refetch on focus, `retry` 1 (`src/app/providers.tsx`).
- List filters live in the URL: read them from `useSearchParams()` in a `useMemo`; don't mirror them into state.
- No data fetching in `useEffect` for new code (a few old typeahead/preview components still do).

## Forms and components

- New forms: react-hook-form + `zodResolver`, schema at module scope, `import * as z from 'zod'` (zod v4), Vietnamese error messages. Disable the submit button while pending; report success and API errors with `toast` from `sonner`.
- Form primitives: `FieldLabel` (pass `htmlFor`), `FieldError` (pass `id={errorId(id)}`), `fieldA11y(id, error)`, `SectionHeader` (icon = Material Symbol name), `getInputCls(disabled, error)`, `focusFirstInvalid(ids)` in `src/components/dashboard/shared/FormPrimitives.tsx`. The domain inputs take an `id` too.
- Data-entry forms guard unsaved input with `useLeaveGuard(dirty)` (`src/components/dashboard/shared/UnsavedChanges.tsx`): it already intercepts in-app link clicks; wrap button exits (Hủy/back) in `requestLeave(...)` and render the returned `dialog`. Turn `dirty` off with a `saved` flag set after a successful save (not react-hook-form's `isSubmitSuccessful`, which is true after a caught failure too).
- Use the domain inputs instead of raw elements: `DatePicker` (value ISO `YYYY-MM-DD`, shows `dd/MM/yyyy`), `GenderSelect` (MALE/FEMALE), `SaintNameSelect` in `src/components/dashboard/shared/`; `TypeaheadInput` (free text that links a record, flags unpicked text) in the same folder; `PriestDropdown`, `ParishionerSearchCombobox`, `HouseholdSearchCombobox`, `BookInfoFields`, `PaginationControls`, `LoadingSection`, `ErrorSection` in `src/components/ui/`.
- Dates for display: `formatDate()` from `src/lib/utils.ts` (vi-VN), not a local copy. Class names: `cn()` from the same file.
- Images: `next/image`, never `<img>`. Tables need a card layout on mobile.
- Modals are hand-written `fixed inset-0` overlays (see `src/app/(dashboard)/settings/accounts/_components/Dialogs.tsx`); there is no Dialog component. Give the panel `role="dialog"` (or `alertdialog`), `aria-modal`, `aria-labelledby`, and put `useDialogFocus(open, onClose, busy)` (`src/components/dashboard/shared/useDialogFocus.ts`) on it for focus, Tab and Escape.

## Design

Source of truth: `src/app/globals.css` (`@theme inline` and `:root`); there is no `tailwind.config`.
- Light theme only, background `bg-vellum` (#FDFBF7), primary `text-primary`/`bg-primary` (#8B2635), text `text-on-surface` (#1C1917) / `text-on-surface-variant`, borders `border-outline` / `border-outline-variant`, surfaces `bg-surface`, `bg-surface-container(-low)`, hover `bg-hover-bg`, plus `error`, `success`, `secondary`.
- Fonts: `font-display` / `font-serif` (Lora) for headings, `font-sans` / `font-body` (Work Sans) for UI.
- Corners 2–4 px (`rounded-sm`, `rounded-md`), pills excepted; light shadows, tonal layering instead of heavy borders.
- Use token classes, not hex values. A class built from a token that does not exist (e.g. `bg-surface-hover`, `muted-foreground`) silently does nothing: check `globals.css` first.
- Icons: Material Symbols (`<span className="material-symbols-outlined">`) or `lucide-react`; match what the surrounding screen uses.
- The product name shown to users is "Sổ Giáo Dân".
- `PRODUCT.md` (users, purpose, constraints) and `DESIGN.md` (the design system in words, "The Parish Register") describe the intent; `globals.css` stays the source of truth for values. Update `DESIGN.md` in the same PR when a token or a recurring component changes.

## Design reviews (Impeccable)

The `impeccable` skill, when installed, reads `PRODUCT.md`, `DESIGN.md` and `.impeccable/`.
- Routine UI changes (a field, a column, a bug): follow `DESIGN.md`; don't load the skill.
- Asked to review, redesign or polish a screen: use `/impeccable <command> <one screen or component>` (`critique`, `audit`, `harden`, `adapt`, `polish`, `clarify`, `onboard`). Avoid `bolder`, `delight`, `overdrive`, `animate`, `colorize`: they work against this product's restraint.
- Before opening a web PR that changes how a screen looks, run `/impeccable audit <changed screen>` against localhost or staging and fix P0/P1 findings or say why not in the PR.
- Never point Impeccable (or any screenshot tool) at production: it holds real parishioners' data.
- Detector ignores live in `.impeccable/config.json` (`cream-palette` is ignored: the vellum background is the brand).

## Sentry

`@sentry/nextjs`, production only, tunnel `/monitoring`. Browser, server and edge share `SENTRY_DATA_COLLECTION` (`src/lib/sentry-data-collection.ts`): no bodies, cookies or query strings. Report API 5xx with `reportApiFailure`. Never send personal data to Sentry or the console.
