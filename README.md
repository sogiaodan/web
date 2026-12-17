# Sổ Giáo Dân — Web

Next.js 16 frontend of Sổ Giáo Dân. One app serves three things:

- the **parish dashboard** (`/dashboard`, `/settings`),
- the **public landing page** (`/`),
- the **system-admin portal**, only on the admin hosts (`admin.sogiaodan.io.vn`, `admin-staging.sogiaodan.io.vn`, locally `admin.localhost`). `src/proxy.ts` rewrites their clean paths to the internal folder `src/app/super-admin/*`.

Coding conventions, data flow and design tokens: [CLAUDE.md](CLAUDE.md). The UI is Vietnamese; code and comments are English.

## Local development

Needs the API running locally (see the api README; it listens on http://localhost:3002).

```bash
npm ci
PORT=3003 NEXT_PUBLIC_API_URL=http://localhost:3002 npm run dev
```

- Parish app: http://localhost:3003 · system-admin portal: http://admin.localhost:3003
- The browser calls `/api/v1/*` on the web origin; `next.config.ts` rewrites it to `NEXT_PUBLIC_API_URL` (fixed when the dev server or build starts).
- Checks: `npm run lint`, `npm run type-check`. There are no unit tests here; end-to-end tests are in the platform repo.

Accounts: none are stored in the repo. Local parish users come from `infra/postgres/seed.dev.sql` and the system admin from the SQL command in `infra/README.md` (see the api README → *Accounts*). Staging QA accounts: platform `tests/config.md`.

## Deployment (Vercel)

| Branch | Environment | URL |
|---|---|---|
| `main` | Production | https://sogiaodan.io.vn, https://admin.sogiaodan.io.vn |
| `develop` | Staging | https://staging.sogiaodan.io.vn, https://admin-staging.sogiaodan.io.vn |
| `release/*` | Release preview (the platform Release Check tests it) | `web-git-<branch-slug>-sogiaodan-projects.vercel.app` |
| other branches | Preview | auto-generated `*.vercel.app` |

Previews and staging use the staging API. Changes reach `develop` through PRs; `main` changes only through a release (platform `/release` skill). Vercel settings and environment variables: `infra/docs/external-services.md` → *Vercel*.
