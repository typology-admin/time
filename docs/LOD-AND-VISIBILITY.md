# LOD bands, tracks & segment visibility

**Purpose:** Extend the global mesh with a full scale hierarchy and a large preloaded catalog, while keeping the default UI focused on common bands and iconic segments. Hidden content is always in Supabase (fast GiST fetch) and revealed via search, track activation, or “show more”.

**Related:** [DATA-AT-SCALE.md](./DATA-AT-SCALE.md) · migration `supabase/migrations/20250607120000_lod_bands_and_visibility.sql`

---

## 1. Three-layer model

| Layer | Table | What it controls |
|-------|--------|------------------|
| **LOD band** | `lod_bands` | Horizontal scale row (cosmological → human → …). Which rows exist and which are visible by default. |
| **Track** | `timeline_tracks` | Thematic lens (culinary, animals, punk rock, record releases). Filters segments; may span bands. |
| **Segment** | `timeline_nodes` | Individual bar. Preloaded in Postgres; `visibility` + `notability` control default display. |

```
User viewport
  → fetch_visible_lod_bands (default bands, or + search-revealed bands)
  → fetch_timeline_nodes_in_viewport (GiST + LOD + visibility filter)
  → optional: activate track → widen visibility / add bands / filter by metadata.track
```

---

## 2. LOD bands (complete scale hierarchy)

Bands are ordered by `scale_order` (lower = deeper time / closer to bottom of canvas).  
**Default visible** bands match today’s UX. All others are pre-registered but hidden until search or manual reveal.

| `id` (enum) | Label | Default visible | Typical entities |
|-------------|-------|-----------------|------------------|
| `tier_0_cosmological` | Cosmological | no | Inflation, recombination, nucleosynthesis |
| `tier_1_galactic` | Galactic | yes (deep zoom) | Galaxy formation, dark ages, large-scale structure |
| `tier_1_stellar` | Stellar | no | Star lifecycles, supernovae, stellar populations |
| `tier_2_planetary` | Planetary | no | Solar system, planets, moons, orbital dynamics |
| `tier_2_geologic` | Geologic | yes | Eons, periods, orogeny, mass extinctions |
| `tier_2_paleoclimate` | Paleoclimate | no | Glaciations, interglacials, climate oscillations |
| `tier_3_evolution` | Biological evolution | no | Species, genera, clades, domestication events |
| `tier_3_era` | Historical era | yes | Empires, wars, treaties, geopolitical arcs |
| `tier_4_cultural` | Art & culture | yes | Movements, literature, film, design |
| `tier_4_technology` | Technology | no | Industrial revolutions, computing eras, infrastructure |
| `tier_5_human` | Human lifespans | yes | People, offices, careers |
| `tier_6_science` | Science & philosophy | yes | Discoveries, theories, institutions |
| `tier_7_economy` | Economy & business | yes | Companies, crises, macro cycles |
| `tier_8_environment` | Environment & ecology | no | Biomes, conservation, anthropocene markers |
| `tier_9_health` | Health & epidemiology | no | Pandemics, public-health eras, medical milestones |
| `tier_10_religion` | Religion & belief | no | Traditions, schisms, missionary periods |
| `tier_11_linguistic` | Language & writing | no | Language families, scripts, standardization |
| `tier_12_agricultural` | Agriculture & food | no | Domestication, green revolutions, culinary history |
| `tier_13_misc` | Miscellaneous | no | Unclassified spans, notes, segments that fit no other band |

**Reveal modes** (`lod_bands.reveal_mode`):

| Mode | When the band appears |
|------|------------------------|
| `default` | Included when zoom maps to this scale and `default_visible = true` |
| `zoom` | Auto-revealed at appropriate zoom level (future: wire in `min_zoom` / `max_zoom`) |
| `search` | Shown when user search matches label or `search_aliases` |
| `manual` | User toggles in band picker / settings |

---

## 3. Segment visibility (preloaded but hidden)

Each `timeline_nodes` row has:

| Column | Purpose |
|--------|---------|
| `visibility` | `featured` · `standard` · `extended` · `search_only` |
| `notability` | 0–100; tie-break for caps and “show more” ordering |
| `metadata.track` | Optional track id(s) for thematic grouping |

| Level | Default fetch | Approx. catalog size (target) | Examples |
|-------|---------------|-------------------------------|----------|
| **featured** | Always (when band visible) | ~100 | Big Bang, Mozart, WWII, Einstein |
| **standard** | Yes | ~2k | Current demo seed + curated anchors |
| **extended** | On “show more” / band expand | ~20k | Full human mesh, genre movements, regional history |
| **search_only** | Search / track / collection expand | ~100k+ | Niche figures, B-side albums, local events |

**RPC default:** `p_visibility_levels = ['featured', 'standard']`  
**Show more:** add `'extended'`  
**Search / track:** pass full set including `'search_only'`

Personal mesh rows ignore visibility (always returned for owner).

---

## 4. Tracks (thematic rows / lenses)

Tracks do **not** add new LOD enum values. They filter and optionally reveal hidden segments across bands.

| Track id | Label | Primary band(s) | Filter hint |
|----------|-------|-----------------|-------------|
| `culinary` | Culinary history | `tier_12_agricultural`, `tier_4_cultural` | `metadata.category = food` |
| `animals` | Animals & species | `tier_3_evolution` | `metadata.category = species` |
| `music-releases` | Record releases | `tier_4_cultural`, `tier_5_human` | `metadata.facet = music-release` |
| `punk-rock` | Punk rock | `tier_4_cultural`, `tier_5_human` | genre / movement Wikidata links |
| `locations` | Places & cities | `tier_3_era`, `tier_5_human` | `metadata.category = place` |
| `climate` | Climate events | `tier_2_paleoclimate` | paleoclimate band + category |
| `pandemics` | Pandemics | `tier_9_health` | health band |
| `spaceflight` | Space exploration | `tier_4_technology`, `tier_6_science` | facet space |

Activating a track should:
1. Reveal its associated LOD band(s) if hidden (`reveal_mode = search`).
2. Widen visibility to at least `extended` for matching segments.
3. Apply metadata / track filter client-side or via future RPC param `p_track_ids`.

---

## 5. Collection expansion (related segments)

Two expansion modes on a segment:

| Mode | Gesture | Result |
|------|---------|--------|
| **Detail** | Double-click | Sub-bars *about* this entity (birth, works, …) under the parent |
| **Collection** | Shift+double-click | Related segments as ephemeral overlay (e.g. punk → musicians) |

Collection overlay uses dashed bars in the Human tier (or inferred tier). Cleared via **Clear related** or deselect.

### 5.1 Grouping hierarchy (punk rock example)

```
Sub-genre / Label / Country  (outer cluster — user picks mode)
  └── Band                   (inner cluster when outer ≠ band)
        └── Musician lifespan bars
```

**Group modes** (toggle in account panel when a segment is selected):

| Mode | Outer cluster | Inner (when applicable) |
|------|---------------|-------------------------|
| `band` | Band name | — |
| `label` | Record label | Band |
| `country` | Country | Band |
| `subgenre` | Sub-genre (e.g. trash punk) | Band |

Wikidata hints fetched per person: P463 (band), P136 (sub-genre), P27 (country), P264 (label).

Layout packs each outer group in a lane block with a header chip: *"Ramones · 3"* or *"Stiff Records · Sex Pistols · 2"*.

UI summary: *Showing 47 of ~200 related in this period · 12 bands*.

### 5.2 Three data layers (recap)

| Layer | Source | Lifetime |
|-------|--------|----------|
| Global mesh | Ingest / seed | Permanent |
| Personal mesh | User lenses | Permanent (auth) |
| Collection overlay | SPARQL + preload search | Session until cleared |

Future: **Pin to personal** promotes a collection + group mode to a saved lens on the personal mesh.

---

## 6. What to add & how (ingest pipeline)

### 5.1 Phase A — Schema (this PR)

- [x] Migration: enum extensions, `lod_bands`, `timeline_tracks`, visibility columns, RPCs
- [ ] Regenerate `database.types.ts` after applying migration
- [ ] Wire UI: band picker, search, visibility toggle (follow-up)

### 5.2 Phase B — Re-tier existing seed

Move rows from overloaded bands into specialized bands where appropriate:

| Current | Move to | Example rows |
|---------|---------|--------------|
| `tier_1_galactic` stellar rows | `tier_1_stellar` | Sun formation, main sequence |
| `tier_2_geologic` climate rows | `tier_2_paleoclimate` | Last Glacial Maximum |
| `tier_2_geologic` species rows | `tier_3_evolution` | Age of dinosaurs (as pop-science span) |
| `tier_4_cultural` tech rows | `tier_4_technology` | Industrial Revolution, Internet Era |

Update `scripts/build-demo-catalog.mjs` row shape:

```js
// [slug, entity_type, title, time_start, time_end, lod_tier, category, wikidata_id, facet?, visibility?, notability?, track?]
['mozart', 'person', 'Mozart', 1756, 1791, 'tier_5_human', 'person', 'Q254', null, 'featured', 95, null],
```

### 5.3 Phase C — Bulk preload (Wikidata ingest)

Per band, run `scripts/wikidata-ingest.mjs` (extend) with SPARQL class → LOD mapping:

| Band | Wikidata entry points | Visibility default |
|------|----------------------|-------------------|
| `tier_5_human` | `wdt:P31 wd:Q5` + occupation/date filters | `extended` |
| `tier_3_evolution` | taxon ranks with temporal range | `extended` |
| `tier_4_cultural` | genres, art movements | `standard` / `extended` |
| `tier_12_agricultural` | crop domestication, cuisine events | `search_only` |

Upsert with `on conflict (wikidata_id) do update`.

### 5.4 Phase D — Featured set curation

Maintain `scripts/catalog-featured.mjs` — explicit list of slugs/Q-ids that must stay `featured` regardless of ingest batch.

### 5.5 Phase E — Collection expand (runtime overlay)

Click “punk rock” → SPARQL related humans → inject as ephemeral nodes **or** upsert as `search_only` if preloaded. Prefer preload + visibility widen for speed.

---

## 6. SQL surface (API contract)

| Function | Use |
|----------|-----|
| `fetch_visible_lod_bands(p_include_hidden, p_query)` | Band list for sidebar |
| `fetch_timeline_nodes_in_viewport(..., p_visibility_levels, p_track_ids, p_limit)` | Main canvas fetch |
| `search_lod_bands(p_query)` | Band search |
| `search_timeline_nodes(p_query, time range, visibility, limit)` | Segment search |
| `reveal_lod_band(p_band_id)` | Optional: audit log hook (future) |

---

## 7. Agent checklist

- [ ] Apply migration locally: `supabase db push`
- [ ] Mark ~30 seed rows `featured` in catalog generator
- [ ] Add `catalog-evolution.mjs`, `catalog-paleoclimate.mjs`, … per hidden band
- [ ] Extend ingest: `visibility` + `notability` on upsert
- [ ] UI: default fetch uses `featured` + `standard`; search uses full visibility
- [ ] Cap dense windows: `p_limit` default 2000 with “zoom in / search to refine”

---

*Scale hierarchy aligns with physical cosmology → Earth systems → biology → human civilization. Specialized bands are first-class but opt-in.*
