# Sổ Giáo Dân — Web

Next.js frontend of **Sổ Giáo Dân**: parish dashboard, public landing page and system-admin portal. Coding conventions, data flow and design tokens are in [CLAUDE.md](CLAUDE.md); design tokens are defined in `src/app/globals.css`.

---

## 🏛️ SYSTEM ADMINISTRATION (GLOBAL)
- **URL:** `https://admin.sogiaodan.io.vn/login` (staging: `admin-staging.sogiaodan.io.vn`, local: `http://admin.localhost:3000`)
- **Routing:** `src/proxy.ts` rewrites the admin host's clean paths (`/login`, `/churches`, …) to the internal route folder `src/app/super-admin/*`; `/super-admin` never appears in URLs. Config + paths: `src/lib/admin-host.ts` (use `ADMIN_PATHS` for links).
- **Role Requirement:** `SYSTEM_ADMIN` (verified against `v1/system-admin/login`).

---

## 🛠️ LOCAL DEVELOPMENT GUIDE
...
### 🔑 Accounts (DEV / STAGING)
No default account or password is stored in the repo.
- **Church users (local dev):** load `infra/postgres/seed.dev.sql` into your dev database after the API has started once. It creates `gx.tanthinh@gmail.com` (ADMIN, Tân Thịnh) with the password you choose: see the api README → *Church users*.
- **System admin (local dev):** create it with the SQL command in `infra/README.md` → *Super Admin Account*.
- **Staging:** QA accounts and the super admin are listed in platform `tests/config.md` (passwords in the GitHub environment `staging` / local `.env.e2e`).

---

## 🚀 CI/CD & DEPLOYMENT WORKFLOW

The Web Frontend is hosted on **Vercel** with an automated Git-to-Deploy pipeline.

### 🌳 Branch Strategy & Environments
| Branch | Environment | Domain | Purpose |
| :--- | :--- | :--- | :--- |
| `main` | **Production** | [sogiaodan.io.vn](https://sogiaodan.io.vn) | Live application for end-users. |
| `develop` | **Staging Preview** | [staging.sogiaodan.io.vn](https://staging.sogiaodan.io.vn) | Day-to-day testing with Staging API. |
| `release/*` | **Release Preview** | `web-git-<branch-slug>-sogiaodan-projects.vercel.app` | Release candidate; the platform `Release Check` runs smoke and API tests here (with Staging API). |
| `feature/*` | **Preview** | Auto-generated `.vercel.app` URL | Individual feature testing. |

### 🛠️ Build Configuration (Vercel)
- **Framework Preset:** Next.js
- **Root Directory:** `./` (If connected directly to `web` repo) or `web/` (If connected to `platform` repo)
- **Build Command:** `npm run build`
- **Output Directory:** `.next` (default — managed by Vercel automatically)
- **Install Command:** `npm ci`
- **Node.js Version:** `20.x`


### 📡 Environment Variables (Vercel Dashboard)
Configure under **Project Settings > Environment Variables**:

| Variable | Value | Scope |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | `https://api.sogiaodan.io.vn` | **Production** |
| `NEXT_PUBLIC_API_URL` | `https://api-staging.sogiaodan.io.vn` | **Preview** |
| `NEXT_PUBLIC_APP_URL` | `https://sogiaodan.io.vn` | **Production** |

### 🔄 Deployment Steps
1. **Local Development:** Create a `feature/your-feature` branch from `develop`.
2. **Pull Request (to `develop`):** Create a PR to merge into `develop`.
    - Vercel will automatically generate a **Preview URL** for code review.
3. **Staging Deployment:** Once merged into `develop`, Vercel auto-deploys to the staging preview environment.
4. **Production Deployment:** Create a PR from `develop` into `main`.
    - Once merged, changes are live on `sogiaodan.io.vn`.

> [!IMPORTANT]
> **Vercel Connection:** If connecting the standalone `web` repo, the **Root Directory** is `./`. If connecting the parent `platform` repo, set it to `web/`. All builds run standard `npm run build` — no Cloudflare adapters or Edge Runtime required.

> [!NOTE]
> **API Proxying:** `next.config.ts` rewrites `/api/:path*` to the backend, making all client-side `fetch('/api/v1/...')` calls same-origin. The browser attaches the host-only `SameSite=Strict` session cookie, so there are no CORS issues.