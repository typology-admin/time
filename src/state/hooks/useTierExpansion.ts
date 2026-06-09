import { useCallback, useState, useMemo } from 'react'
import type { LodTier } from '../../data/types/timeline'
import {
  cycleTierExpansion,
  defaultTierExpansion,
  type TierExpansionMode,
} from '../tierExpansion'

export function useTierExpansion(displayTiers?: readonly LodTier[]) {
  const [expansion, setExpansion] = useState(() => defaultTierExpansion(displayTiers))

  const mergedExpansion = useMemo(() => {
    if (!displayTiers?.length) return expansion
    let changed = false
    const next = { ...expansion }
    for (const tier of displayTiers) {
      if (!(tier in next)) {
        next[tier] = 'compact'
        changed = true
      }
    }
    return changed ? next : expansion
  }, [expansion, displayTiers])

  const cycleTier = useCallback((tier: LodTier) => {
    setExpansion((prev) => ({
      ...prev,
      [tier]: cycleTierExpansion(prev[tier] ?? 'compact'),
    }))
  }, [])

  return { expansion: mergedExpansion, cycleTier }
}

export type { TierExpansionMode }
