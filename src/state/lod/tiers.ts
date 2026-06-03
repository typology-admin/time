import type { LodTier } from '../../data/types/timeline'

/** Strict LOD assignment metadata (ingestion + UI fetch filter). */
export const LOD_TIERS: readonly LodTier[] = [
  'tier_1_galactic',
  'tier_2_geologic',
  'tier_3_era',
  'tier_4_cultural',
  'tier_5_human',
] as const

export const LOD_LABELS: Record<LodTier, string> = {
  tier_1_galactic: 'Galactic / cosmological',
  tier_2_geologic: 'Geologic',
  tier_3_era: 'Historical era',
  tier_4_cultural: 'Art & culture',
  tier_5_human: 'Human lifespans',
}
