# Deploy · time.typology.network

## Stack

- **Build:** Vite (`npm run build`) — bakes `VITE_*` into the client bundle at build time.
- **Host:** Cloudflare Pages project `time-5t3` (domains: time.typology.network, time-5t3.pages.dev)
- **CI:** `.github/workflows/deploy.yml` on push to `main`
- **API:** Supabase project `xkkwpjiabvlokrtisdmc`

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

**API token scope:** A token that can manage “all domains” (all zones) is fine. Pages deploy also needs **Account → Cloudflare Pages → Edit** on the same account as `CLOUDFLARE_ACCOUNT_ID`. Domain access does not imply a Pages project named `time-typology` exists — CI resolves the project by custom domain `time.typology.network` when possible.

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

## Cloudflare Pages (alternative)

If you build on Cloudflare instead of GitHub:

1. Pages → `time-typology` → **Settings** → **Environment variables**
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for **Production**
3. Trigger a new deployment

## Troubleshooting CI

- **`already exists` (code 8000002) on create**: Harmless — project `time-5t3` exists; CI now treats this as success. If you saw this before, it was a false “missing project” due to wrangler JSON using `"Project Name"` not `name`.
- **`Project not found` (code 8000007)**: Wrong project name or wrong `CLOUDFLARE_ACCOUNT_ID` (not a token permission issue).
  1. Confirm `CLOUDFLARE_ACCOUNT_ID` matches the account where **time.typology.network** is attached (Dashboard → sidebar → Account ID).
  2. CI runs `scripts/resolve-pages-project.mjs` to find the project that owns that domain. Optional override: `CLOUDFLARE_PAGES_PROJECT` = dashboard project name (for **time.typology.network** / **time-5t3.pages.dev** use `time-5t3`, not the full hostname).
  3. If no project has the domain yet, CI creates fallback `time-typology` — then add the custom domain in Pages settings.
- **`npx` failed / wrangler-action**: The repo deploys **Pages static assets** only. Do not use a root `wrangler.toml` with a Worker `main` — that breaks `wrangler pages deploy`. Worker config lives under `workers/cache/wrangler.toml`.
- **Missing Cloudflare secrets**: Add `CLOUDFLARE_API_TOKEN` (Account → Cloudflare Pages → **Edit**) and `CLOUDFLARE_ACCOUNT_ID` alongside the Supabase vars.

### CI shows Node.js 20 deprecation warning

The workflow uses **Node 24** via `actions/setup-node`. If you still see a deprecation notice, it is harmless noise from older action metadata; the job Node version is 24.

### List Pages projects locally

```bash
export CLOUDFLARE_API_TOKEN="…"
export CLOUDFLARE_ACCOUNT_ID="…"
npx wrangler pages project list
```

## Verify production

```bash
curl -sS https://time.typology.network/assets/index-*.js  # pick hash from index.html
# Must NOT contain: placeholder.supabase.co
```

In the browser, the header should not show a Supabase configuration error; timeline bars should appear at default zoom after seed data exists.

## Database

```bash
supabase db push
psql "$DATABASE_URL" -f supabase/seed.sql
```
