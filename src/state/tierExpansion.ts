import type { LodTier } from '../data/types/timeline'
import { DISPLAY_TIERS_TOP_TO_BOTTOM } from './lod/displayTiers'

export type TierExpansionMode = 'collapsed' | 'compact' | 'expanded'

export function cycleTierExpansion(mode: TierExpansionMode): TierExpansionMode {
  return mode === 'collapsed' ? 'compact' : 'collapsed'
}

/** True when only `tier` is visible among `displayTiers`. */
export function isTierSoloed(
  expansion: Record<LodTier, TierExpansionMode>,
  tier: LodTier,
  displayTiers: readonly LodTier[],
): boolean {
  if (!displayTiers.includes(tier)) return false
  return displayTiers.every((t) => {
    const mode = expansion[t] ?? 'compact'
    return t === tier ? mode !== 'collapsed' : mode === 'collapsed'
  })
}

/** Collapse every other LOD row so only `tier` remains visible. */
export function applySoloTierExpansion(
  expansion: Record<LodTier, TierExpansionMode>,
  tier: LodTier,
  displayTiers: readonly LodTier[] = DISPLAY_TIERS_TOP_TO_BOTTOM,
): Record<LodTier, TierExpansionMode> {
  const tiers = displayTiers.length ? displayTiers : DISPLAY_TIERS_TOP_TO_BOTTOM
  const next = { ...expansion }
  for (const t of tiers) {
    next[t] =
      t === tier
        ? expansion[t] === 'collapsed'
          ? 'compact'
          : (expansion[t] ?? 'compact')
        : 'collapsed'
  }
  if (next[tier] === 'collapsed') next[tier] = 'compact'
  return next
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
  'Click to collapse or expand · Double-click to show only this row (again to restore)'
