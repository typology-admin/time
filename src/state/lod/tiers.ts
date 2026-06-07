import type { LodTier } from '../../data/types/timeline'

/** Default visible LOD bands (legacy seed / demo). Extended bands live in `lod_bands` table. */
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
  tier_0_cosmological: 'Cosmological',
  tier_1_galactic: 'Galactic / cosmological',
  tier_1_stellar: 'Stellar',
  tier_2_planetary: 'Planetary',
  tier_2_geologic: 'Geologic',
  tier_2_paleoclimate: 'Paleoclimate',
  tier_3_evolution: 'Biological evolution',
  tier_3_era: 'Historical era',
  tier_4_cultural: 'Art & culture',
  tier_4_technology: 'Technology',
  tier_5_human: 'Human lifespans',
  tier_6_science: 'Science & philosophy',
  tier_7_economy: 'Economy & business',
  tier_8_environment: 'Environment & ecology',
  tier_9_health: 'Health & epidemiology',
  tier_10_religion: 'Religion & belief',
  tier_11_linguistic: 'Language & writing',
  tier_12_agricultural: 'Agriculture & food',
  tier_13_misc: 'Miscellaneous',
}

export function lodTierLabel(tier: LodTier, labelMap?: Record<string, string>): string {
  return labelMap?.[tier] ?? LOD_LABELS[tier] ?? tier
}
