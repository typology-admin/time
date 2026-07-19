import { useCallback, useMemo, useRef, useState } from 'react'
import type { LodTier } from '../../data/types/timeline'
import {
  applySoloTierExpansion,
  cycleTierExpansion,
  defaultTierExpansion,
  isTierSoloed,
  type TierExpansionMode,
} from '../tierExpansion'

export function useTierExpansion(displayTiers?: readonly LodTier[]) {
  const [expansion, setExpansion] = useState(() => defaultTierExpansion(displayTiers))
  /** Expansion snapshot taken just before entering solo — restored on exit. */
  const preSoloRef = useRef<Record<LodTier, TierExpansionMode> | null>(null)
  const soloedTierRef = useRef<LodTier | null>(null)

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
    // Leaving solo via normal expand/collapse clears the restore snapshot.
    if (soloedTierRef.current != null) {
      soloedTierRef.current = null
      preSoloRef.current = null
    }
    setExpansion((prev) => ({
      ...prev,
      [tier]: cycleTierExpansion(prev[tier] ?? 'compact'),
    }))
  }, [])

  const soloTier = useCallback(
    (tier: LodTier) => {
      const tiers = displayTiers ?? []
      setExpansion((prev) => {
        const exiting =
          soloedTierRef.current === tier ||
          (soloedTierRef.current == null && isTierSoloed(prev, tier, tiers))

        if (exiting) {
          const restored = preSoloRef.current
          preSoloRef.current = null
          soloedTierRef.current = null
          if (restored) return restored
          // Fallback: reopen every visible row.
          const next = { ...prev }
          for (const t of tiers) next[t] = 'compact'
          return next
        }

        preSoloRef.current = { ...prev }
        soloedTierRef.current = tier
        return applySoloTierExpansion(prev, tier, tiers)
      })
    },
    [displayTiers],
  )

  const revealTier = useCallback((tier: LodTier) => {
    setExpansion((prev) => {
      if ((prev[tier] ?? 'compact') !== 'collapsed') return prev
      return { ...prev, [tier]: 'compact' }
    })
  }, [])

  return { expansion: mergedExpansion, cycleTier, soloTier, revealTier }
}

export type { TierExpansionMode }
