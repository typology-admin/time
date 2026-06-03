# Architecture · Phase 1–3

See [ROADMAP.md](./ROADMAP.md) for milestones. Phase 3 adds `timeAxis` (signed log scale), pan/wheel navigation, and URL hash sync via `useTimelineNavigation`.

## Layer separation

| Layer | Path | Responsibility |
|-------|------|----------------|
| **Data** | `src/data/` | Supabase client, RPC queries, `TimelineNode` types |
| **State / LOD** | `src/state/` | Zoom → viewport, log/linear mode, LOD tier selection, `useTimelineData` |
| **Presentation** | `src/presentation/` | Canvas draw loop only; no fetch logic |
| **App** | `src/app/` | Composition root |
| **Edge** | `workers/cache/` | Cloudflare KV cache (stub) |
| **Compute** | `wasm/` | Rust grid math (future) |

## Data flow

```
useTimelineNavigation → ZoomState (level, viewport, lodTiers, scaleMode) + pan/zoom + hash
      ↓
useTimelineData → fetchTimelineNodes (RPC GiST bbox + LOD)
      ↓
TimelineCanvas → drawGrid (time ticks) / drawTimelineNodes (lanes)
```

## Database

- One table: `timeline_nodes` (polymorphic `entity_type`, JSONB `metadata`)
- `time_geom`: generated LineString on the year axis
- GiST index + `fetch_timeline_nodes_in_viewport` for bbox overlap
- RLS: global read-only; personal overlay per `auth.uid()`

## LOD tiers

1. Galactic · 2. Geologic · 3. Era · 4. Cultural · 5. Human

Assigned at ingestion; never inferred client-side except zoom→tier mapping for fetch.
