# time · typology.network

Seamless zoom from deep (logarithmic) time to human (linear) history.  
**Domain:** [time.typology.network](https://time.typology.network)  
**Repo:** `git@github.com:typology-admin/time.git`  
**Supabase:** `xkkwpjiabvlokrtisdmc`

## Roadmap

Milestone plan: [docs/ROADMAP.md](docs/ROADMAP.md) · Data at scale: [docs/DATA-AT-SCALE.md](docs/DATA-AT-SCALE.md) · Production env: [docs/DEPLOY.md](docs/DEPLOY.md)

## Architecture

```
src/
├── app/              # Shell, routing
├── data/             # Supabase client, RPC queries, shared types
├── state/            # LOD math, zoom/viewport, data-fetch hooks
├── presentation/     # Canvas grid + typographic chrome (no decorative UI)
└── styles/           # Rams-minimal tokens

supabase/migrations/  # PostGIS GiST interval index on timeline_nodes
workers/cache/        # Cloudflare KV edge cache (stub)
wasm/                 # Rust → Wasm compute (future)
```

### Data model

Single polymorphic `timeline_nodes` table (not separate People/Eras tables):

- **Global mesh** (`mesh_source = global`) — read-only Wikidata facts  
- **Personal overlay** (`mesh_source = personal`) — user CRUD with RLS  

Spatial queries use a generated `time_geom` LineString and GiST overlap via `fetch_timeline_nodes_in_viewport`.

### LOD

Seven LOD tiers at ingestion; the UI fetches active tiers for the current viewport via PostGIS RPC.

## Setup

```bash
cp .env.example .env.local   # add anon key from Supabase dashboard
npm install
npm run dev
```

If you see a **Cloudflare Pages** setup message locally, delete `public/runtime-config.json` (created by a production build without keys) and restart `npm run dev`.

### Database

```bash
# With Supabase CLI linked to xkkwpjiabvlokrtisdmc
supabase db push
psql "$DATABASE_URL" -f supabase/seed.sql   # optional demo nodes
```

Migration `init_timeline_nodes` is already applied on project `xkkwpjiabvlokrtisdmc`.

### Deploy (Cloudflare Pages)

GitHub Actions workflow `.github/workflows/deploy.yml` builds and deploys `dist` to Pages project `time-typology`. Add repository secrets:

- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`

Custom domain: `time.typology.network` (configure in Cloudflare Pages dashboard).

### Git remote (deploy key)

```bash
export GIT_SSH_COMMAND="ssh -i ~/.ssh/time -o IdentitiesOnly=yes"
git fetch origin
git pull origin main --no-rebase --allow-unrelated-histories --no-edit
git push -u origin main
```

Or: `./scripts/sync-and-push.sh` (after resolving any merge conflicts).

## Scripts

| Command        | Description        |
|----------------|--------------------|
| `npm run dev`  | Vite dev server    |
| `npm run build`| Production build   |
| `npm run typecheck` | `tsc --noEmit` |
