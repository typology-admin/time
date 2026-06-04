# time.typology.network — Milestone roadmap

Living plan for **time** (typology).

| Phase | Milestone | Status |
|-------|-----------|--------|
| **1** | Foundation | **Done** |
| **2** | Usable viewer | **Done** |
| **3** | Navigation & scale | **In progress** (~90%) |
| **4** | Personal mesh & auth | Planned |
| **5** | Data at scale | Planned |
| **6** | Edge & compute | Planned |

---

## Phase 1 — Foundation ✅

**Goal:** Prove the stack end-to-end.

- [x] `timeline_nodes` + PostGIS GiST + `fetch_timeline_nodes_in_viewport`
- [x] LOD tiers (ingestion + fetch filter)
- [x] React/Vite canvas shell, zoom slider
- [x] Supabase RLS (global read, personal CRUD schema)
- [x] Cloudflare Pages deploy workflow
- [x] Demo seed (`supabase/seed.sql`)

---

## Phase 2 — Usable viewer ✅

**Goal:** Live site loads data; default view shows content; parallel intervals use vertical space.

- [x] Build-time env validation + clear runtime error when Supabase is not configured
- [x] Deploy checklist (`docs/DEPLOY.md`)
- [x] Viewport/zoom: deep-time zoom-out uses full axis (seed nodes visible)
- [x] LOD fetch: cumulative tiers when zoomed out (coarser tiers stay visible)
- [x] Lane layout: overlapping intervals stack in parallel rows across canvas height
- [x] Time-axis tick labels (major divisions by scale mode)
- [x] Empty state copy when viewport has no nodes (distinct from error)

---

## Phase 3 — Navigation & scale 🚧

**Goal:** Explore time like a map, not a single slider.

- [x] Pan/drag on canvas (update viewport `timeMin` / `timeMax`)
- [x] Wheel/pinch zoom anchored at cursor
- [x] Log-scale mapping for negative / deep-time years (signed log10)
- [x] URL hash sync for viewport + zoom (shareable views, e.g. `#z=0.12&min=…&max=…`)
- [x] Double-tap / double-click segment → zoom viewport to that interval
- [x] Per-tier row bands (collapse / compact / expand), galactic row at bottom
- [x] Bottom hover nav (Year 0, deep time, ± zoom)
- [x] Demo catalog: 160+ hardcoded events (`demo-catalog.json` + `seed.sql` via `npm run seed:generate`)
- [ ] Minimap or range scrubber

---

## Phase 4 — Personal mesh & auth

**Goal:** User overlay on global Wikidata mesh.

- [ ] Supabase Auth UI (magic link or OAuth)
- [ ] Create / edit / delete personal `timeline_nodes`
- [ ] Visual distinction: global vs personal lanes (style + legend)
- [ ] Merge fetch: global + personal in one viewport query or parallel RPCs

---

## Phase 5 — Data at scale

**Goal:** Real content at scale (beyond demo seed).

**Agent / dev reference:** [DATA-AT-SCALE.md](./DATA-AT-SCALE.md)

- [x] Expanded demo seed (`npm run seed:generate`, 600+ events)
- [x] Ingest skeleton (`npm run ingest:wikidata -- --dry-run`)
- [ ] Wikidata ingestion pipeline (entity → `timeline_nodes`, LOD assignment)
- [ ] Ingestion validation for `time_start` / `time_end` / `lod_tier`
- [ ] Category / entity-type lane grouping option
- [ ] Pagination or tile-based fetch for dense human-scale windows

---

## Phase 6 — Edge & compute

**Goal:** Performance and offline-friendly caching.

- [ ] Wire `workers/cache/` KV cache keyed by viewport + LOD
- [ ] Rust/WASM module for lane packing + grid snapping (`wasm/`)
- [ ] Observability (RPC latency, cache hit rate)

---

## Deploy

See [DEPLOY.md](./DEPLOY.md). Production Pages project: **time-5t3** (domains: time.typology.network, time-5t3.pages.dev).
