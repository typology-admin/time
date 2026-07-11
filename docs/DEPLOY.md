# Deploy · time.typology.network

## Stack

- **Build:** Vite (`npm run build`) — writes `runtime-config.json` and injects `__TIME_CONFIG__` into `index.html`.
- **Host:** Cloudflare Pages project **`time-5t3`** (domains: time.typology.network, time-5t3.pages.dev)
- **Deploy paths (pick one or configure both):**
  1. **Cloudflare Pages Git build** — Cloudflare clones the repo and runs `npm run build` (log line: `Executing user command: npm run build`).
  2. **GitHub Actions** — `.github/workflows/deploy.yml` builds and `wrangler pages deploy dist`.
- **API:** Supabase project `xkkwpjiabvlokrtisdmc`

If the build log shows **Cloudflare** cloning the repo (not `actions/checkout`), you must set env vars in the **Cloudflare Pages dashboard** (below). GitHub Actions secrets alone are not enough for that pipeline.

## Required environment variables

| Variable | Example | Where |
|----------|---------|--------|
| `VITE_SUPABASE_URL` | `https://xkkwpjiabvlokrtisdmc.supabase.co` | GitHub Actions secrets **or** Cloudflare Pages → Settings → Environment variables (Production) |
| `VITE_SUPABASE_ANON_KEY` | (from Supabase dashboard) | Same |
| `CLOUDFLARE_API_TOKEN` | Pages deploy token | GitHub Actions secrets only |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account id | GitHub Actions secrets only |
| `CLOUDFLARE_PAGES_PROJECT` | (optional) Pages **project name** e.g. `time-5t3` — not `time-5t3.pages.dev` | GitHub Actions secrets |

The anon key is safe to embed in the frontend bundle; RLS enforces access. CI writes **`public/runtime-config.json`** (copied to `dist/`) before build; the app loads it at startup. It must still be present **during `npm run build`** — an empty secret blocks the build or leaves no config.

**Local dev:** `cp .env.example .env.local` and set `VITE_SUPABASE_ANON_KEY`, or `cp public/runtime-config.example.json public/runtime-config.json` and fill the key.

**API token scope:** Use an **API Token** (My Profile → **API Tokens**, or Manage Account → **Account API tokens**), **not** the Global API Key. Wrangler rejects Global API Keys with `Invalid access token [9109]`.

**User vs account tokens:** User tokens start with `cfut_` (verify via `/user/tokens/verify`). Account tokens start with `cfat_` (verify via `/accounts/{id}/tokens/verify`). Both work for Pages deploy if they include **Pages Write**; CI preflight handles both.

### Create token (2026 permission UI)

Cloudflare’s custom-token picker groups permissions by **category** (Developer Platform, DNS & Zones, App Security, Cache & Performance, …). Most visible rows are **Zone-scoped** (DNS, WAF, Page Rules, Zone SSL, …). **Zone permissions alone cannot deploy Pages.**

1. **Account resources:** Include the account that owns project **`time-5t3`** (Account ID → `CLOUDFLARE_ACCOUNT_ID`).
2. **Account permissions:** Add **Cloudflare Pages → Edit** (API name: `Pages Write`).
   - Use the permission **search** box and type `Pages` if you do not see it in a category list.
3. **Optional:** Account → Account Settings → **Read**; User → User Details → **Read** (helps Wrangler / CI verify).
4. **Not enough by themselves:** Zone DNS/WAF/Cache, **Apps** (deprecated), Cloud Connector, or Zone Workers Routes — unless **Pages → Edit** is also on the **Account**.
5. **Template shortcut:** **Edit Cloudflare Workers** → Use template → **add** Account → **Cloudflare Pages → Edit** (the template does not include Pages).

Paste **only** the token string into GitHub secret `CLOUDFLARE_API_TOKEN` (no `Bearer` prefix). Copy **Account ID** from the dashboard sidebar into `CLOUDFLARE_ACCOUNT_ID`.

If `CLOUDFLARE_PAGES_PROJECT` is set (e.g. `time-5t3`), CI skips project discovery but still needs a valid token for deploy.

## GitHub Actions secrets

Repository → **Settings** → **Secrets and variables** → **Actions** → New repository secret:

```
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
CLOUDFLARE_API_TOKEN
CLOUDFLARE_ACCOUNT_ID
```

Then redeploy:

```bash
git push origin main
# or: Actions → Deploy → Run workflow
```

## Cloudflare Pages Git build (required if CF builds the repo)

Your failed build (`Production build blocked — missing: VITE_SUPABASE_*`) means Cloudflare is building without Supabase env vars.

1. [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → project **`time-5t3`**
2. **Settings** → **Environment variables**
3. Add for **Production** (and **Preview** if you use preview deployments):

| Variable | Value |
|----------|--------|
| `VITE_SUPABASE_URL` | `https://xkkwpjiabvlokrtisdmc.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Supabase → Settings → API → **anon** / publishable key |

4. **Save** → **Deployments** → **Retry deployment** on the failed build (or push an empty commit).

Build should log `Wrote public/runtime-config.json` and `Injected __TIME_CONFIG__ into dist/index.html`.

**Without dashboard env vars:** the build can still complete, but the site shows setup instructions until you add the variables above.

**Alternative (no dashboard vars):** copy `config/supabase.build.example.json` → `config/supabase.build.json`, paste your anon key, commit, and push (anon key is public in the client bundle; RLS protects data).

### One pipeline only (recommended)

To avoid duplicate or conflicting deploys:

- **Option A:** Use **Cloudflare Git build** only — set env vars above; disable or ignore the GitHub **Deploy** workflow.
- **Option B:** Use **GitHub Actions** only — Pages → **Settings** → **Build** → disconnect Git build or set build command empty; rely on `wrangler pages deploy` from Actions.

## Troubleshooting CI

- **`already exists` (code 8000002) on create**: Harmless — project `time-5t3` exists; CI now treats this as success. If you saw this before, it was a false “missing project” due to wrangler JSON using `"Project Name"` not `name`.
- **`Project not found` (code 8000007)**: Wrong project name or wrong `CLOUDFLARE_ACCOUNT_ID` (not a token permission issue).
  1. Confirm `CLOUDFLARE_ACCOUNT_ID` matches the account where **time.typology.network** is attached (Dashboard → sidebar → Account ID).
  2. CI runs `scripts/resolve-pages-project.mjs` to find the project that owns that domain. Optional override: `CLOUDFLARE_PAGES_PROJECT` = dashboard project name (for **time.typology.network** / **time-5t3.pages.dev** use `time-5t3`, not the full hostname).
  3. If no project has the domain yet, CI creates fallback `time-typology` — then add the custom domain in Pages settings.
- **`npx` failed / wrangler-action**: The repo deploys **Pages static assets** only. Do not use a root `wrangler.toml` with a Worker `main` — that breaks `wrangler pages deploy`. Worker config lives under `workers/cache/wrangler.toml`.
- **Missing Cloudflare secrets**: Add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` alongside the Supabase vars.
- **`Invalid access token [9109]` / `Authentication error [10000]`**: Wrong credential type or value.
  1. Must be an **API Token** — **not** the Global API Key.
  2. Token needs **Account → Cloudflare Pages → Edit** (search `Pages` in the 2026 permission UI; Zone-only tokens fail).
  3. Paste the token only (no `Bearer`, no quotes, no trailing newline).
  4. Re-save the secret and re-run **Actions → Deploy → Run workflow**.
  5. CI runs `scripts/verify-cloudflare-token.mjs` before Wrangler.
- **Permission picker shows DNS/WAF/Cache but no Pages**: You are likely adding **Zone** permissions. Switch to **Account resources** + search **Pages** → **Edit**.

### CI shows Node.js 20 deprecation warning

The workflow uses **Node 24** via `actions/setup-node`. If you still see a deprecation notice, it is harmless noise from older action metadata; the job Node version is 24.

### List Pages projects locally

```bash
export CLOUDFLARE_API_TOKEN="…"
export CLOUDFLARE_ACCOUNT_ID="…"
npx wrangler pages project list
```

## Verify production

1. Bottom-right **version badge** (e.g. `v42`) — increments each build (git commit count on CF, run number on GHA).
2. View page source — contains `<script id="time-build-meta">window.__TIME_CONFIG__=`
3. Timeline bars load; header must not say “Failed to load timeline”.

```bash
curl -sS https://time.typology.network/ | grep -o 'index-[^"]*\.js'
# JS bundle must NOT contain placeholder.supabase.co
```

## Database

```bash
supabase db push
psql "$DATABASE_URL" -f supabase/seed.sql
```
