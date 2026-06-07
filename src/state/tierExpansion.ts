import type { LodTier } from '../data/types/timeline'
import { DISPLAY_TIERS_TOP_TO_BOTTOM } from './lod/displayTiers'

export type TierExpansionMode = 'collapsed' | 'compact' | 'expanded'

export function cycleTierExpansion(mode: TierExpansionMode): TierExpansionMode {
  return mode === 'collapsed' ? 'compact' : 'collapsed'
}

export function defaultTierExpansion(
  tiers: readonly LodTier[] = DISPLAY_TIERS_TOP_TO_BOTTOM,
): Record<LodTier, TierExpansionMode> {
  const out = {} as Record<LodTier, TierExpansionMode>
  for (const tier of tiers) {
    out[tier] = 'compact'
  }
  return out
}

export const TIER_LABEL_TOOLTIP =
  'Click to collapse or expand this row'
