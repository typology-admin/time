/** LOD tiers assigned at ingestion; UI fetches only the active tier(s). */
export type LodTier =
  | 'tier_0_cosmological'
  | 'tier_1_galactic'
  | 'tier_1_stellar'
  | 'tier_2_planetary'
  | 'tier_2_geologic'
  | 'tier_2_paleoclimate'
  | 'tier_3_evolution'
  | 'tier_3_era'
  | 'tier_4_cultural'
  | 'tier_4_technology'
  | 'tier_5_human'
  | 'tier_6_science'
  | 'tier_7_economy'
  | 'tier_8_environment'
  | 'tier_9_health'
  | 'tier_10_religion'
  | 'tier_11_linguistic'
  | 'tier_12_agricultural'
  | 'tier_13_misc'
  | 'tier_14_news'
  | 'tier_15_weather'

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
