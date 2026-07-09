import type { LodTier } from '../data/types/timeline'

export const TIER_ACCENT_HUES_STORAGE_KEY = 'time.tierAccentHues'

export type TierAccentHueOverrides = Partial<Record<LodTier, number>>

export function readTierAccentHueOverrides(): TierAccentHueOverrides {
  try {
    const raw = localStorage.getItem(TIER_ACCENT_HUES_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return {}
    const out: TierAccentHueOverrides = {}
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value !== 'number' || !Number.isFinite(value)) continue
      out[key as LodTier] = Math.round(value) % 360
    }
    return out
  } catch {
    return {}
  }
}

export function writeTierAccentHueOverrides(overrides: TierAccentHueOverrides): void {
  try {
    if (Object.keys(overrides).length === 0) {
      localStorage.removeItem(TIER_ACCENT_HUES_STORAGE_KEY)
      return
    }
    localStorage.setItem(TIER_ACCENT_HUES_STORAGE_KEY, JSON.stringify(overrides))
  } catch {
    /* ignore */
  }
}
