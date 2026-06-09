import { useCallback, useRef, useState } from 'react'
import type { CollectionExpansionSummary, CollectionGroupMode } from '../../data/types/collectionGroup'
import {
  loadCollectionExpansion,
  loadThemeRelationExpansions,
  tiersNeededForCollection,
  type CollectionLoadResult,
  type ThemeRelationLoadResult,
} from '../../data/collectionExpansion'
import type { TimelineNode, ViewportBounds } from '../../data/types/timeline'

const COLLECTION_CACHE_GENERATION = 5

export function useSegmentCollection() {
  const cacheRef = useRef<Map<string, CollectionLoadResult>>(new Map())
  const requestGenRef = useRef(0)
  const [collectionBySourceId, setCollectionBySourceId] = useState<
    Record<string, CollectionLoadResult>
  >({})
  const [collectionSourceId, setCollectionSourceId] = useState<string | null>(null)
  const [themeCollectionNodes, setThemeCollectionNodes] = useState<TimelineNode[]>([])
  const [themeAnchorIds, setThemeAnchorIds] = useState<string[]>([])
  const [loadingThemeId, setLoadingThemeId] = useState<string | null>(null)
  const [groupMode, setGroupMode] = useState<CollectionGroupMode>('organization')
  const [loadingSourceId, setLoadingSourceId] = useState<string | null>(null)

  const ensureCollection = useCallback(
    async (parent: TimelineNode, viewport: ViewportBounds, mode: CollectionGroupMode = groupMode) => {
      const cacheKey = `${COLLECTION_CACHE_GENERATION}:${parent.id}:${mode}`
      const cached = cacheRef.current.get(cacheKey)
      if (cached) {
        setCollectionBySourceId((prev) =>
          prev[parent.id] === cached ? prev : { ...prev, [parent.id]: cached },
        )
        setCollectionSourceId(parent.id)
        setGroupMode(mode)
        return cached
      }

      const requestGen = ++requestGenRef.current
      setLoadingSourceId(parent.id)
      setCollectionSourceId(parent.id)
      setGroupMode(mode)
      try {
        const result = await loadCollectionExpansion(parent, viewport, mode)
        if (requestGen !== requestGenRef.current) return result
        cacheRef.current.set(cacheKey, result)
        setCollectionBySourceId((prev) => ({ ...prev, [parent.id]: result }))
        return result
      } finally {
        if (requestGen === requestGenRef.current) {
          setLoadingSourceId((id) => (id === parent.id ? null : id))
        }
      }
    },
    [groupMode],
  )

  const clearCollection = useCallback((sourceId?: string | null) => {
    if (sourceId) {
      setCollectionBySourceId((prev) => {
        if (!(sourceId in prev)) return prev
        const next = { ...prev }
        delete next[sourceId]
        return next
      })
      setCollectionSourceId((current) => (current === sourceId ? null : current))
      return
    }
    setCollectionSourceId(null)
  }, [])

  const ensureThemeCollections = useCallback(
    async (themeId: string, viewport: ViewportBounds): Promise<ThemeRelationLoadResult> => {
      setLoadingThemeId(themeId)
      setCollectionSourceId(null)
      try {
        const result = await loadThemeRelationExpansions(themeId, viewport)
        setThemeCollectionNodes(result.nodes)
        setThemeAnchorIds(result.anchorIds)
        return result
      } finally {
        setLoadingThemeId((id) => (id === themeId ? null : id))
      }
    },
    [],
  )

  const clearThemeCollections = useCallback(() => {
    setThemeCollectionNodes([])
    setThemeAnchorIds([])
    setLoadingThemeId(null)
  }, [])

  const activeResult = collectionSourceId ? collectionBySourceId[collectionSourceId] : null
  const activeCollectionNodes = activeResult?.nodes ?? []
  const collectionSummary: CollectionExpansionSummary | null = activeResult?.summary ?? null
  const activeCollectionTiers = tiersNeededForCollection(activeCollectionNodes)
  const themeCollectionTiers = tiersNeededForCollection(themeCollectionNodes)

  return {
    collectionSourceId,
    groupMode,
    setGroupMode,
    loadingSourceId,
    loadingThemeId,
    ensureCollection,
    clearCollection,
    ensureThemeCollections,
    clearThemeCollections,
    activeCollectionNodes,
    themeCollectionNodes,
    themeAnchorIds,
    collectionSummary,
    activeCollectionTiers,
    themeCollectionTiers,
  }
}
