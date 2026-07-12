import type { LodTier } from '../../data/types/timeline'
import { getLocale, tierDescriptionFor, tierLabelFor } from '../../i18n'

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
  tier_14_news: 'News & current events',
  tier_15_weather: 'Weather & temperatures',
}

/** Short row descriptions for settings UI and offline fallback. */
export const LOD_DESCRIPTIONS: Record<LodTier, string> = {
  tier_0_cosmological: 'Earliest universe: inflation, nucleosynthesis, recombination.',
  tier_1_galactic: 'Galaxy-scale structure, dark ages, large-scale cosmic evolution.',
  tier_1_stellar: 'Star formation, main-sequence lifetimes, supernovae, stellar populations.',
  tier_2_planetary: 'Solar system bodies, planetary formation, moons, orbital history.',
  tier_2_geologic: 'Geologic eons, periods, orogeny, and Earth-system milestones.',
  tier_2_paleoclimate: 'Glacial cycles, interglacials, and long-term climate oscillations.',
  tier_3_evolution: 'Species, genera, clades, and evolutionary spans.',
  tier_3_era: 'Empires, wars, treaties, and geopolitical arcs.',
  tier_4_cultural: 'Movements, literature, film, music, and design.',
  tier_4_technology: 'Industrial revolutions, computing eras, and infrastructure paradigms.',
  tier_5_human: 'Individual people, careers, offices, and biographical spans.',
  tier_6_science: 'Discoveries, theories, institutions, and philosophical schools.',
  tier_7_economy: 'Companies, markets, crises, and macro-economic eras.',
  tier_8_environment: 'Biomes, conservation eras, pollution, and anthropocene markers.',
  tier_9_health: 'Pandemics, public-health policy, and medical milestones.',
  tier_10_religion: 'Religious traditions, schisms, reforms, and missionary periods.',
  tier_11_linguistic: 'Language families, scripts, standardization, and literacy shifts.',
  tier_12_agricultural: 'Domestication, agricultural revolutions, and culinary history.',
  tier_13_misc: 'Catch-all for segments that do not fit any other scale band (user notes, odd facts, unclassified spans).',
  tier_14_news: 'Headlines from GDELT — revealed when zooming below year scale.',
  tier_15_weather: 'Daily forecast and historical temperatures from Open-Meteo.',
}

export function lodTierLabel(tier: LodTier, labelMap?: Record<string, string>): string {
  const translated = tierLabelFor(getLocale(), tier)
  if (translated) return translated
  return labelMap?.[tier] ?? LOD_LABELS[tier] ?? tier
}

export function lodTierDescription(tier: LodTier, bandDescription?: string): string {
  const translated = tierDescriptionFor(getLocale(), tier)
  if (translated) return translated
  return bandDescription?.trim() || LOD_DESCRIPTIONS[tier] || ''
}
