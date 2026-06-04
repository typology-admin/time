import type { LodTier } from '../../data/types/timeline'

/** Strict LOD assignment metadata (ingestion + UI fetch filter). */
export const LOD_TIERS: readonly LodTier[] = [
  'tier_1_galactic',
  'tier_2_geologic',
  'tier_3_era',
  'tier_4_cultural',
  'tier_6_science',
  'tier_5_human',
  'tier_7_economy',
] as const

/** Visual stack: human at top, galactic on the bottom row. */
export const LOD_DISPLAY_TIERS: readonly LodTier[] = [
  'tier_5_human',
  'tier_7_economy',
  'tier_6_science',
  'tier_4_cultural',
  'tier_3_era',
  'tier_2_geologic',
  'tier_1_galactic',
] as const

export const LOD_LABELS: Record<LodTier, string> = {
  tier_1_galactic: 'Galactic / cosmological',
  tier_2_geologic: 'Geologic',
  tier_3_era: 'Historical era',
  tier_4_cultural: 'Art & culture',
  tier_6_science: 'Science & philosophy',
  tier_5_human: 'Human lifespans',
  tier_7_economy: 'Economy & business',
}
