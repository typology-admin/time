import { useCallback, useEffect, useMemo, useState } from 'react'
import type { LodBand } from '../../data/types/lodBand'
import type { LodTier } from '../../data/types/timeline'
import {
  fetchVisibleLodBands,
  lodBandLabelMap,
  lodBandsToDisplayTiers,
} from '../../data/queries/fetchLodBands'
import { DISPLAY_TIERS_TOP_TO_BOTTOM } from '../lod/displayTiers'
import { LOD_LABELS, LOD_DESCRIPTIONS } from '../lod/tiers'

const ESSENTIAL_DEFAULT_VISIBLE = new Set<LodTier>([
  'tier_1_galactic',
  'tier_2_geologic',
  'tier_3_era',
  'tier_5_human',
])

const FALLBACK_BANDS: LodBand[] = DISPLAY_TIERS_TOP_TO_BOTTOM.map((id, index) => ({
  id,
  slug: id.replace('tier_', '').replace(/_/g, '-'),
  label: LOD_LABELS[id],
  short_label: LOD_LABELS[id].split(/\s/)[0] ?? id,
  description: LOD_DESCRIPTIONS[id],
  scale_order: (DISPLAY_TIERS_TOP_TO_BOTTOM.length - index) * 10,
  scale_group: 'human_civilization',
  default_visible: ESSENTIAL_DEFAULT_VISIBLE.has(id),
  reveal_mode: 'default',
  min_zoom: null,
  max_zoom: null,
  search_aliases: [],
  wikidata_hints: {},
}))

export function useLodBands() {
  const [bands, setBands] = useState<LodBand[]>(FALLBACK_BANDS)
  const [revealedIds, setRevealedIds] = useState<Set<LodTier>>(() => new Set())
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      const rows = await fetchVisibleLodBands({ includeHidden: true })
      if (rows.length) setBands(rows)
    } catch {
      /* keep fallback */
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const rows = await fetchVisibleLodBands({ includeHidden: true })
        if (!cancelled && rows.length) setBands(rows)
      } catch {
        /* keep fallback */
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [])

  const revealBand = useCallback((bandId: LodTier) => {
    setRevealedIds((prev) => {
      if (prev.has(bandId)) return prev
      const next = new Set(prev)
      next.add(bandId)
      return next
    })
  }, [])

  const revealBands = useCallback((bandIds: LodTier[]) => {
    setRevealedIds((prev) => {
      const next = new Set(prev)
      let changed = false
      for (const id of bandIds) {
        if (!next.has(id)) {
          next.add(id)
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [])

  const visibleBands = useMemo(() => {
    return bands.filter((b) => b.default_visible || revealedIds.has(b.id))
  }, [bands, revealedIds])

  const displayTiers = useMemo(() => lodBandsToDisplayTiers(visibleBands), [visibleBands])
  const labelMap = useMemo(() => {
    const dynamic = lodBandLabelMap(bands)
    return { ...LOD_LABELS, ...dynamic }
  }, [bands])

  return {
    bands,
    visibleBands,
    displayTiers,
    labelMap,
    loading,
    reload,
    revealBand,
    revealBands,
  }
}
