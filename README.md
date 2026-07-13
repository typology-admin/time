# time

**An interactive timeline from cosmic deep time to human history on a single canvas.**

Explore billions of years and day-scale detail without changing tools. Pan, zoom, and reveal level-of-detail (LOD) rows for eras, culture, science, people, news, weather, and more.

**Live demo:** [time.typology.network](https://time.typology.network)

---

## Features

- **Continuous zoom** — logarithmic deep time transitions into linear human-scale history (years → months → weeks → days).
- **LOD rows** — configurable scale bands with zoom-gated reveal, search, and manual toggles.
- **Spatial queries** — PostGIS GiST overlap fetches only segments visible in the viewport.
- **Global + personal mesh** — read-only Wikidata catalog plus per-user overlays with RLS.
- **Sub-year pulse** — GDELT headlines and Open-Meteo forecast/historical temperatures on dedicated rows.
- **Shareable views** — URL hash encodes zoom level, viewport, and optional story/chronicle state.
- **i18n** — English and German UI strings (additional locales stubbed).

---

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Vite, Canvas 2D |
| API / auth | Supabase (Postgres + PostGIS, RPC, RLS) |
| Deploy | Cloudflare Pages (GitHub Actions workflow included) |
| Edge (stub) | Cloudflare Workers KV cache under `workers/cache/` |

---

## Quick start

### Prerequisites

- Node.js 20+ (CI uses 24)
- npm
- A [Supabase](https://supabase.com) project with PostGIS enabled (for full backend features)

### 1. Clone and install

```bash
git clone https://github.com/your-org/time.git
cd time
npm install
```

### 2. Configure Supabase

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Alternatively, copy `public/runtime-config.example.json` to `public/runtime-config.json` and fill in the same values.

### 3. Run locally

```bash
npm run dev
```

Open the URL Vite prints (typically `http://localhost:5173`).

> **Note:** If you see a Cloudflare Pages setup banner locally, delete `public/runtime-config.json` (left over from a production build) and restart `npm run dev`.

---

## Database

Apply schema migrations to your Supabase project:

```bash
supabase link --project-ref your-project-ref
supabase db push
```

Optional demo catalog:

```bash
psql "$DATABASE_URL" -f supabase/seed.sql
```

Regenerate the client-side demo catalog from scripts:

```bash
npm run seed:generate
```

See [docs/DATA-AT-SCALE.md](docs/DATA-AT-SCALE.md) for ingestion, visibility tiers, and LOD band registry details.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Production build (requires Supabase env vars) |
| `npm run typecheck` | TypeScript check (`tsc -b --noEmit`) |
| `npm run lint` | ESLint |
| `npm run preview` | Preview production build locally |
| `npm run seed:generate` | Rebuild `demo-catalog.json` and `supabase/seed.sql` |
| `npm run ingest:wikidata` | Wikidata ingest pipeline (advanced) |

---

## Project structure

```
src/
├── app/              # App shell
├── data/             # Supabase client, queries, types, demo catalog
├── state/            # Zoom/viewport, LOD, hooks, time axis math
├── presentation/     # Canvas, components, modals
└── styles/           # Design tokens and global CSS

supabase/
├── migrations/       # Postgres schema, RPCs, LOD band registry
└── seed.sql          # Generated demo nodes

workers/cache/        # Cloudflare KV edge cache (stub)
wasm/                 # Future Rust → Wasm compute
docs/                 # Architecture, deploy, roadmap, design system
```

### Data model

A single polymorphic `timeline_nodes` table stores all segment types:

| `mesh_source` | Purpose |
|---------------|---------|
| `global` | Read-only catalog (Wikidata-backed demo seed) |
| `personal` | User-owned segments (CRUD with RLS) |

Segments carry a `lod_tier`, time bounds, metadata JSON, and a generated `time_geom` line for GiST overlap queries via `fetch_timeline_nodes_in_viewport`.

---

## Deployment

Production deploys use `.github/workflows/deploy.yml` (build → Cloudflare Pages).

Required secrets:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

Full instructions: [docs/DEPLOY.md](docs/DEPLOY.md)

---

## Documentation

| Doc | Contents |
|-----|----------|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Layers, data flow, navigation |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Milestones and phase plan |
| [docs/DATA-AT-SCALE.md](docs/DATA-AT-SCALE.md) | Catalog, LOD bands, visibility |
| [docs/LOD-AND-VISIBILITY.md](docs/LOD-AND-VISIBILITY.md) | LOD registry and reveal modes |
| [docs/DEPLOY.md](docs/DEPLOY.md) | CI, Cloudflare Pages, env vars |
| [docs/design-system.html](docs/design-system.html) | UI tokens and component reference |

---

## Contributing

Issues and pull requests are welcome. Before opening a PR:

1. Run `npm run typecheck` and `npm run lint`.
2. Keep changes scoped — prefer focused diffs over drive-by refactors.
3. Update docs when behavior, env vars, or migrations change.

For large features, open an issue first to align on approach.

---

## License

[MIT](LICENSE) — see `LICENSE` for the full text.
