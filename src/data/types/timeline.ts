/** LOD tiers assigned at ingestion; UI fetches only the active tier(s). */
export type LodTier =
  | 'tier_1_galactic'
  | 'tier_2_geologic'
  | 'tier_3_era'
  | 'tier_4_cultural'
  | 'tier_5_human'

export type MeshSource = 'global' | 'personal'

export type TimeScaleMode = 'log' | 'linear'

export interface TimelineNode {
  id: string
  mesh_source: MeshSource
  owner_id: string | null
  entity_type: string
  title: string
  time_start: number
  time_end: number
  lod_tier: LodTier
  metadata: Record<string, unknown>
  wikidata_id: string | null
}

export interface ViewportBounds {
  /** Visible interval in astronomical years (same axis as DB). */
  timeMin: number
  timeMax: number
}

export interface ZoomState {
  /** 0 = deepest zoom-out (deep time), 1 = maximum zoom-in (human scale). */
  level: number
  scaleMode: TimeScaleMode
  viewport: ViewportBounds
  activeLodTiers: LodTier[]
}
