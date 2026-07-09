import { useCallback, useEffect, useState } from 'react'
import type { LodTier } from '../../data/types/timeline'
import { setTierHueOverrides } from '../lod/tierColors'
import {
  readTierAccentHueOverrides,
  writeTierAccentHueOverrides,
  type TierAccentHueOverrides,
} from '../tierAccentColors'

export function useTierAccentColors() {
  const [overrides, setOverrides] = useState<TierAccentHueOverrides>(() => readTierAccentHueOverrides())

  useEffect(() => {
    setTierHueOverrides(overrides)
  }, [overrides])

  const setTierAccentHue = useCallback((tier: LodTier, hue: number | null) => {
    setOverrides((prev: TierAccentHueOverrides) => {
      const next = { ...prev }
      if (hue == null) delete next[tier]
      else next[tier] = Math.round(hue) % 360
      writeTierAccentHueOverrides(next)
      return next
    })
  }, [])

  const resetTierAccentHue = useCallback(
    (tier: LodTier) => {
      setTierAccentHue(tier, null)
    },
    [setTierAccentHue],
  )

  return { tierAccentHues: overrides, setTierAccentHue, resetTierAccentHue }
}
