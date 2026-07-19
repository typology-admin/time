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
  tier_0_cosmological: 'Cosmic origins',
  tier_1_galactic: 'Galaxies',
  tier_1_stellar: 'Stars',
  tier_2_planetary: 'Solar system',
  tier_2_geologic: 'Earth history',
  tier_2_paleoclimate: 'Climate history',
  tier_3_evolution: 'Evolution of life',
  tier_3_era: 'Historical periods',
  tier_4_cultural: 'Arts & culture',
  tier_4_technology: 'Technology',
  tier_5_human: 'Biographies',
  tier_6_science: 'Ideas & science',
  tier_7_economy: 'Economy & trade',
  tier_8_environment: 'Ecosystems',
  tier_9_health: 'Health & disease',
  tier_10_religion: 'Belief systems',
  tier_11_linguistic: 'Languages & scripts',
  tier_12_agricultural: 'Food & farming',
  tier_13_misc: 'Miscellaneous',
  tier_14_news: 'Current events',
  tier_15_weather: 'Weather',
}

/** Short row descriptions for settings UI and offline fallback. */
export const LOD_DESCRIPTIONS: Record<LodTier, string> = {
  tier_0_cosmological: 'Big Bang to earliest cosmic structure — inflation, nucleosynthesis, recombination.',
  tier_1_galactic: 'Galaxy formation, dark ages, and large-scale cosmic structure.',
  tier_1_stellar: 'Star formation, stellar lifetimes, supernovae, and stellar populations.',
  tier_2_planetary: 'Solar-system bodies, planetary formation, moons, and orbital history.',
  tier_2_geologic: 'Eons, periods, tectonics, and Earth-system milestones (Big History: Earth).',
  tier_2_paleoclimate: 'Ice ages, interglacials, and long-term climate change.',
  tier_3_evolution: 'Species, genera, and evolutionary lineages across deep time.',
  tier_3_era: 'Ages, empires, wars, and geopolitical arcs — the historian’s periodization band.',
  tier_4_cultural: 'Art movements, literature, film, music, and design.',
  tier_4_technology: 'Industrial revolutions, computing eras, and infrastructure paradigms.',
  tier_5_human: 'Individual lives, careers, offices, and biographical spans.',
  tier_6_science: 'Discoveries, theories, institutions, and schools of thought.',
  tier_7_economy: 'Markets, firms, crises, and long trade cycles.',
  tier_8_environment: 'Biomes, conservation eras, and Anthropocene markers.',
  tier_9_health: 'Pandemics, public health, and medical milestones.',
  tier_10_religion: 'Faith traditions, schisms, reforms, and missionary eras.',
  tier_11_linguistic: 'Language families, writing systems, and literacy shifts.',
  tier_12_agricultural: 'Domestication, agrarian revolutions, and foodways.',
  tier_13_misc: 'Segments that do not fit another scale band.',
  tier_14_news: 'Headlines and near-term events (revealed at fine zoom).',
  tier_15_weather: 'Daily weather and temperature series.',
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
