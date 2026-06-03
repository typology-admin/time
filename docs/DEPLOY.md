# Deploy · time.typology.network

## Stack

- **Build:** Vite (`npm run build`) — bakes `VITE_*` into the client bundle at build time.
- **Host:** Cloudflare Pages project `time-typology`
- **CI:** `.github/workflows/deploy.yml` on push to `main`
- **API:** Supabase project `xkkwpjiabvlokrtisdmc`

## Required environment variables

| Variable | Example | Where |
|----------|---------|--------|
| `VITE_SUPABASE_URL` | `https://xkkwpjiabvlokrtisdmc.supabase.co` | GitHub Actions secrets **or** Cloudflare Pages → Settings → Environment variables (Production) |
| `VITE_SUPABASE_ANON_KEY` | (from Supabase dashboard) | Same |
| `CLOUDFLARE_API_TOKEN` | Pages deploy token | GitHub Actions secrets only |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account id | GitHub Actions secrets only |

The anon key is safe to embed in the frontend bundle; RLS enforces access. It must still be present **during `npm run build`** — an empty secret produces a broken site that calls `placeholder.supabase.co`.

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

- **`npx` failed / wrangler-action**: The repo deploys **Pages static assets** only. Do not use a root `wrangler.toml` with a Worker `main` — that breaks `wrangler pages deploy`. Worker config lives under `workers/cache/wrangler.toml`.
- **Missing Cloudflare secrets**: Add `CLOUDFLARE_API_TOKEN` (Pages + Workers edit) and `CLOUDFLARE_ACCOUNT_ID` alongside the Supabase vars.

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
