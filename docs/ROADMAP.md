# time.typology.network — Milestone roadmap

Living plan for **time** (typology). Phase 1 is shipped; Phase 2 is in progress in-repo.

| Phase | Milestone | Status |
|-------|-----------|--------|
| **1** | Foundation | **Done** |
| **2** | Usable viewer | **In progress** |
| **3** | Navigation & scale | Planned |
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

**Known gaps carried forward:** production build without Supabase env vars, empty default viewport, list-style Y layout.

---

## Phase 2 — Usable viewer 🚧

**Goal:** Live site loads data; default view shows content; parallel intervals use vertical space.

- [x] Build-time env validation + clear runtime error when Supabase is not configured
- [x] Deploy checklist (`docs/DEPLOY.md`)
- [x] Viewport/zoom: deep-time zoom-out uses full axis (seed nodes visible)
- [x] LOD fetch: cumulative tiers when zoomed out (coarser tiers stay visible)
- [x] Lane layout: overlapping intervals stack in parallel rows across canvas height
- [ ] Time-axis tick labels (major divisions by scale mode)
- [ ] Empty state copy when viewport has no nodes (distinct from error)

**Exit criteria:** `time.typology.network` loads bars without manual zoom; overlapping demo nodes render on separate lanes.

---

## Phase 3 — Navigation & scale

**Goal:** Explore time like a map, not a single slider.

- [ ] Pan/drag on canvas (update viewport `timeMin` / `timeMax`)
- [ ] Wheel/pinch zoom anchored at cursor
- [ ] Log-scale mapping for negative / deep-time years (not linear fallback)
- [ ] Minimap or range scrubber
- [ ] URL hash or query sync for viewport + zoom (shareable views)

---

## Phase 4 — Personal mesh & auth

**Goal:** User overlay on global Wikidata mesh.

- [ ] Supabase Auth UI (magic link or OAuth)
- [ ] Create / edit / delete personal `timeline_nodes`
- [ ] Visual distinction: global vs personal lanes (style + legend)
- [ ] Merge fetch: global + personal in one viewport query or parallel RPCs

---

## Phase 5 — Data at scale

**Goal:** Real content, not six seed rows.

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

## Production checklist (Phase 2 blocker)

If the site shows **“Supabase not configured”** or **“Failed to load timeline”**:

1. Supabase Dashboard → Project **xkkwpjiabvlokrtisdmc** → Settings → API → copy **anon** key.
2. Set GitHub Actions secrets (or Cloudflare Pages env vars for the build step):
   - `VITE_SUPABASE_URL` = `https://xkkwpjiabvlokrtisdmc.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = (anon key)
3. Re-run deploy: push to `main` or `workflow_dispatch` on **Deploy**.

See [DEPLOY.md](./DEPLOY.md) for details.
