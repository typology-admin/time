export type TierRowLayoutMode = 'combined' | 'divided'

export const TIER_ROW_LAYOUT_STORAGE_KEY = 'time.tierRowLayout'

export function readTierRowLayoutMode(): TierRowLayoutMode {
  try {
    const stored = localStorage.getItem(TIER_ROW_LAYOUT_STORAGE_KEY)
    if (stored === 'divided') return 'divided'
  } catch {
    /* ignore */
  }
  return 'combined'
}

export function writeTierRowLayoutMode(mode: TierRowLayoutMode): void {
  try {
    localStorage.setItem(TIER_ROW_LAYOUT_STORAGE_KEY, mode)
  } catch {
    /* ignore */
  }
}
