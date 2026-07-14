import { useCallback, useState } from 'react'
import type { LodTier } from '../../data/types/timeline'
import {
  applyTierFilterToggle,
  defaultTierFilters,
  readTierFilters,
  type TierFilterState,
  writeTierFilters,
} from '../tierFilters'

export function useTierFilters() {
  const [filters, setFilters] = useState<TierFilterState>(readTierFilters)

  const toggleFilter = useCallback((tier: LodTier, filterId: string) => {
    setFilters((prev) => {
      const next = applyTierFilterToggle(prev, tier, filterId)
      writeTierFilters(next)
      return next
    })
  }, [])

  const resetTierFilters = useCallback((tier: LodTier) => {
    setFilters((prev) => {
      const defaults = defaultTierFilters()[tier]
      if (!defaults) return prev
      const next = { ...prev, [tier]: { ...defaults } }
      writeTierFilters(next)
      return next
    })
  }, [])

  return { filters, toggleFilter, resetTierFilters }
}
