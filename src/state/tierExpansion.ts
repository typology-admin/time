import type { LodTier } from '../data/types/timeline'
import { DISPLAY_TIERS_TOP_TO_BOTTOM } from './lod/displayTiers'

export type TierExpansionMode = 'collapsed' | 'compact' | 'expanded'

const CYCLE: TierExpansionMode[] = ['collapsed', 'compact', 'expanded']

export function cycleTierExpansion(mode: TierExpansionMode): TierExpansionMode {
  const i = CYCLE.indexOf(mode)
  return CYCLE[(i + 1) % CYCLE.length]
}

export function defaultTierExpansion(): Record<LodTier, TierExpansionMode> {
  const out = {} as Record<LodTier, TierExpansionMode>
  for (const tier of DISPLAY_TIERS_TOP_TO_BOTTOM) {
    out[tier] = 'compact'
  }
  return out
}

export const TIER_LABEL_TOOLTIP =
  'Click a row label (left) to step: collapsed → compact sub-rows → expanded (taller band)'
