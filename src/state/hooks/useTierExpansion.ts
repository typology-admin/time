import { useCallback, useEffect, useState } from 'react'
import type { LodTier } from '../../data/types/timeline'
import {
  cycleTierExpansion,
  defaultTierExpansion,
  type TierExpansionMode,
} from '../tierExpansion'

export function useTierExpansion(displayTiers?: readonly LodTier[]) {
  const [expansion, setExpansion] = useState(() => defaultTierExpansion(displayTiers))

  useEffect(() => {
    if (!displayTiers?.length) return
    setExpansion((prev) => {
      let changed = false
      const next = { ...prev }
      for (const tier of displayTiers) {
        if (!(tier in next)) {
          next[tier] = 'compact'
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [displayTiers])

  const cycleTier = useCallback((tier: LodTier) => {
    setExpansion((prev) => ({
      ...prev,
      [tier]: cycleTierExpansion(prev[tier] ?? 'compact'),
    }))
  }, [])

  return { expansion, cycleTier }
}

export type { TierExpansionMode }
