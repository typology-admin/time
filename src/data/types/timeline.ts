/** LOD tiers assigned at ingestion; UI fetches only the active tier(s). */
export type LodTier =
  | 'tier_1_galactic'
  | 'tier_2_geologic'
  | 'tier_3_era'
  | 'tier_4_cultural'
  | 'tier_6_science'
  | 'tier_5_human'
  | 'tier_7_economy'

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
  /** 0 = billions … 1 = years (snapped). */
  level: number
  snapIndex: number
  snapLabel: string
  scaleMode: TimeScaleMode
  viewport: ViewportBounds
  activeLodTiers: LodTier[]
}
