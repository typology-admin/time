# Data at scale — development reference

**Purpose:** Single reference for humans and coding agents extending **time** beyond the demo catalog toward a live global mesh (Supabase + Wikidata). Read this before ingest work, catalog growth, or API changes.

**Related:** [ROADMAP.md](./ROADMAP.md) Phase 5 · [ARCHITECTURE.md](./ARCHITECTURE.md) · [LOD-AND-VISIBILITY.md](./LOD-AND-VISIBILITY.md) · [DEPLOY.md](./DEPLOY.md)

---

## 1. Mental model

| Concept | What the user sees | Where it lives |
|--------|-------------------|----------------|
| **Segment** | A bar on an LOD row | `timeline_nodes` row (or demo JSON merged client-side) |
| **Sub-segment** | Detail bars after double-click expand | Not in DB today; loaded on demand |
| **LOD tier** | Horizontal band (human, economy, era, …) | `lod_tier` enum — assigned at **ingestion**, filtered at fetch |
| **Demo catalog** | ~600+ curated rows | `scripts/catalog-*.mjs` → `demo-catalog.json` + `supabase/seed.sql` |
| **Global mesh** | Same table, production scale | `timeline_nodes` where `mesh_source = 'global'` |

The UI **does not** need a new “timeline API” for segments. It already calls Supabase:

```ts
// src/data/queries/fetchTimelineNodes.ts
getSupabase().rpc('fetch_timeline_nodes_in_viewport', { p_time_min, p_time_max, p_lod_tiers, ... })
```

```ts
// src/state/hooks/useTimelineData.ts
const remote = await fetchTimelineNodes({ viewport, lodTiers })
const nodes = mergeWithDemoNodes(remote, viewport)  // demo fills gaps / offline
```

**Goal:** More rows in Postgres (ingest), eventually less reliance on `mergeWithDemoNodes`. Sub-segments scale via Wikidata fetch + cache, or optional child rows in DB.

---

## 2. Current LOD tiers (ingestion contract)

Full band registry (19 bands, default-visible subset): **[LOD-AND-VISIBILITY.md](./LOD-AND-VISIBILITY.md)**.

| `lod_tier` | Label (UI) | Typical entities |
|------------|------------|------------------|
| `tier_1_galactic` | Galactic / cosmological | Epochs, cosmology |
| `tier_2_geologic` | Geologic | Periods, extinction events |
| `tier_3_era` | Historical era | Empires, wars, geopolitical events |
| `tier_4_cultural` | Art & culture | Movements, literature, film, **design** |
| `tier_5_human` | Human lifespans | People, awards, sports, politics |
| `tier_6_science` | Science & philosophy | Discoveries, philosophy |
| `tier_7_economy` | Economy & business | Companies, crises, macro eras |

- Defined in: `src/data/types/timeline.ts`, `src/state/lod/tiers.ts`
- DB enum migration: `supabase/migrations/20250604120000_add_economy_lod_tier.sql`
- Filters: `src/state/tierFilters.ts` (`metadata.category`, optional `metadata.facet`, `metadata.award`)

**Rule:** Never infer `lod_tier` in the canvas. Assign at ingest from entity type + Wikidata class.

---

## 3. Segment pipeline (main bars)

### 3.1 Runtime path

```
viewport + activeLodTiers
  → fetch_timeline_nodes_in_viewport (GiST on time_geom)
  → mergeWithDemoNodes (dedupe by wikidata_id)
  → tierFilters + lane layout → canvas
```

RPC definition: `supabase/migrations/20250603120000_init_timeline_nodes.sql`

### 3.2 Curated growth (today)

1. Add rows to `scripts/catalog-*.mjs` (or `HISTORICAL_CATALOG` in `build-demo-catalog.mjs`).
2. Run `npm run seed:generate` → updates `src/data/demo-catalog.json` and `supabase/seed.sql`.
3. Apply seed on Supabase (`supabase db push` / SQL editor).
4. Deploy app with Supabase env vars so RPC returns the same rows.

Row shape: `[slug, entity_type, title, time_start, time_end, lod_tier, category, wikidata_id, facet?]`

### 3.3 Wikidata ingest (Phase 5 — build this out)

**Script entry point:** `scripts/wikidata-ingest.mjs` (skeleton; extend per section below).

**Ingest steps:**

1. **Select** entities (SPARQL or Q-id list) for one LOD band (start with `tier_5_human`).
2. **Resolve dates** from claims (see property table §5).
3. **Map** → `entity_type`, `metadata.category`, `metadata.facet`, `lod_tier`.
4. **Validate** `time_start <= time_end`, sane year range, required `wikidata_id`.
5. **Upsert** into `timeline_nodes` (`mesh_source = 'global'`, unique on `wikidata_id` recommended).
6. **Re-run** `seed:generate` only if demo catalog should stay in sync for offline dev.

**Do not** load millions of entities client-side. Density is bounded by viewport RPC (+ future pagination).

### 3.4 Fetch limits (before large human ingest)

- [ ] Add `LIMIT` / keyset pagination to `fetch_timeline_nodes_in_viewport` or a tiled RPC.
- [ ] Optional: `p_max_rows` default (e.g. 500) with client “zoom in for more” empty state.
- [ ] Index: GiST on `time_geom` already exists; monitor query time on narrow human windows.

---

## 4. Sub-segment pipeline (expand / details)

### 4.1 Runtime path

```
double-click segment
  → useSegmentDetails.ensureDetails(parent)
  → loadSegmentDetails(parent)  // src/data/segmentDetails.ts
       1. DETAIL_BY_SLUG (hand-authored, demo slugs only)
       2. fetchWikidataSegmentDetails (live API, Q-ids)
       3. fallbackDetails (start/end labels)
  → detailNodesForParent → rendered as child bars (metadata.isDetail = true)
```

Wikidata client: `src/data/fetchWikidataDetails.ts` — property list in §5.

### 4.2 Scaling sub-segments (without DB)

- Extend `PROPERTY_SPECS` (more P-ids, qualifiers P580/P582).
- Cache responses: in-memory (per session), then Cloudflare KV (`workers/cache/`), then Supabase JSONB column or `timeline_nodes` children.
- Respect Wikidata rate limits; batch `wbgetentities` ids ≤ 50.

### 4.3 Scaling sub-segments (with DB)

Optional schema pattern (no migration yet):

- Child rows: same table, `metadata.parentId`, `metadata.isDetail: true`, same `lod_tier` as parent.
- Ingest job precomputes details for hot Q-ids.
- Fetch: extend RPC or second query `parent_id = any(...)`.

---

## 5. Wikidata property cheat sheet

### Segments (bar span)

| Use | Property | Notes |
|-----|----------|--------|
| Person birth / death | P569, P570 | → `time_start` / `time_end` for `tier_5_human` |
| Org inception / dissolved | P571, P576 | → `tier_7_economy` or era |
| Event point | P585, P580+P582 | Single year or range |
| Work/publication | P577 on related item | Resolve via related entity (see `fetchWikidataDetails`) |

### Sub-segments (already used in expand)

| Property | Kind | File |
|----------|------|------|
| P569, P570 | event | `fetchWikidataDetails.ts` |
| P19, P20, P937 | location | same |
| P26, P22, P25, P40 | relationship / family | same |
| P800, P39 | work / office | same |
| P571, P576, P112 | org / founded | same |

Avoid **P793** (significant event) for undated bulk claims — removed from detail fetch after bad dates.

---

## 6. Environment & verification

| Step | Command / check |
|------|------------------|
| Regenerate demo + seed SQL | `npm run seed:generate` |
| Typecheck | `npm run typecheck` |
| Local dev | `npm run dev` (needs `.env.local` Supabase keys) |
| Dry-run Wikidata ingest | `npm run ingest:wikidata -- --dry-run --tier tier_5_human --limit 20` |
| Production | Secrets in GitHub + Cloudflare per [DEPLOY.md](./DEPLOY.md) |
| DB migrations | Apply all `supabase/migrations/*.sql` including `tier_7_economy` |

**Verify API path:** Open app → network tab → Supabase RPC `fetch_timeline_nodes_in_viewport` returns rows; canvas shows segments without relying only on demo merge.

---

## 7. Agent checklist (pick one task per PR)

- [ ] **Catalog:** Add curated rows in `scripts/catalog-*.mjs`, run `seed:generate`, no hand-edit of `demo-catalog.json`.
- [ ] **Ingest:** Extend `scripts/wikidata-ingest.mjs` for one entity class; output SQL or Supabase upsert.
- [ ] **RPC:** Pagination / row cap on viewport fetch; update `database.types.ts` if RPC signature changes.
- [ ] **Details:** Add P-ids to `PROPERTY_SPECS`; bump `DETAILS_CACHE_GENERATION` in `useSegmentDetails.ts`.
- [ ] **Filters:** New `metadata.category` / facet → `src/state/tierFilters.ts` + catalog facet field.
- [ ] **LOD:** New enum value → migration + `LodTier` type + `tiers.ts` + `tierColors.ts` + `tokens.css` + `TierLabelColumn.tsx`.
- [ ] **Copy:** About modal (`TimelineAboutModal.tsx`) — describe global mesh, not “demo only”, when ingest is live.
- [ ] **Docs:** Keep this file and ROADMAP Phase 5 in sync.

---

## 8. Phased delivery (recommended order)

| Phase | Deliverable | Success criterion |
|-------|-------------|-------------------|
| **5a** | Supabase prod seeded + RPC verified | Site loads segments from DB with env configured |
| **5b** | `wikidata-ingest.mjs` human batch (1k–10k) | Viewport at 1900–2000 shows many lifespans without demo-only |
| **5c** | RPC row limit + UX when truncated | No browser freeze on dense window |
| **5d** | Detail cache (KV or DB) | Re-expand is instant; Wikidata rate limit safe |
| **5e** | Reduce `mergeWithDemoNodes` | Demo optional for offline; prod uses DB mesh |
| **6** | Edge cache for viewport RPC | `workers/cache/` wired |

---

## 9. File index (quick navigation)

```
src/data/queries/fetchTimelineNodes.ts   # Segment fetch
src/data/demoNodes.ts                    # Demo merge
src/data/segmentDetails.ts               # Static detail catalog
src/data/fetchWikidataDetails.ts         # Live sub-segments
src/state/hooks/useTimelineData.ts       # Load hook
src/state/hooks/useSegmentDetails.ts     # Expand hook
src/state/tierFilters.ts                 # Category/facet filters
scripts/build-demo-catalog.mjs           # Seed generator
scripts/catalog-*.mjs                    # Curated slices
scripts/wikidata-ingest.mjs              # Ingest skeleton → extend
supabase/migrations/                     # Schema + RPC
supabase/seed.sql                        # Generated global demo rows
```

---

## 10. Product copy note

Until Phase **5b** ships, About text may mention a “curated catalog” alongside Wikidata. After ingest is live, prefer: **global mesh stored in Supabase, enriched from Wikidata, with optional curated highlights.**

---

*Last aligned with repo: economy tier, awards/sports/design catalogs, viewport RPC, live Wikidata expand.*
