import { useCallback, useState } from 'react'
import type { LodTier } from '../../data/types/timeline'
import {
  cycleTierExpansion,
  defaultTierExpansion,
  type TierExpansionMode,
} from '../tierExpansion'

export function useTierExpansion() {
  const [expansion, setExpansion] = useState(defaultTierExpansion)

  const cycleTier = useCallback((tier: LodTier) => {
    setExpansion((prev) => ({
      ...prev,
      [tier]: cycleTierExpansion(prev[tier] ?? 'compact'),
    }))
  }, [])

  return { expansion, cycleTier }
}

export type { TierExpansionMode }
