import { useCallback, useRef, useState } from 'react'
import type { CollectionExpansionSummary, CollectionGroupMode } from '../../data/types/collectionGroup'
import {
  loadCollectionExpansion,
  tiersNeededForCollection,
  type CollectionLoadResult,
} from '../../data/collectionExpansion'
import type { TimelineNode, ViewportBounds } from '../../data/types/timeline'

const COLLECTION_CACHE_GENERATION = 2

export function useSegmentCollection() {
  const cacheRef = useRef<Map<string, CollectionLoadResult>>(new Map())
  const [collectionBySourceId, setCollectionBySourceId] = useState<
    Record<string, CollectionLoadResult>
  >({})
  const [collectionSourceId, setCollectionSourceId] = useState<string | null>(null)
  const [groupMode, setGroupMode] = useState<CollectionGroupMode>('band')
  const [loadingSourceId, setLoadingSourceId] = useState<string | null>(null)

  const ensureCollection = useCallback(
    async (parent: TimelineNode, viewport: ViewportBounds, mode: CollectionGroupMode = groupMode) => {
      const cacheKey = `${COLLECTION_CACHE_GENERATION}:${parent.id}:${mode}:${viewport.timeMin}:${viewport.timeMax}`
      const cached = cacheRef.current.get(cacheKey)
      if (cached) {
        setCollectionBySourceId((prev) =>
          prev[parent.id] === cached ? prev : { ...prev, [parent.id]: cached },
        )
        setCollectionSourceId(parent.id)
        setGroupMode(mode)
        return cached
      }

      setLoadingSourceId(parent.id)
      setCollectionSourceId(parent.id)
      setGroupMode(mode)
      try {
        const result = await loadCollectionExpansion(parent, viewport, mode)
        cacheRef.current.set(cacheKey, result)
        setCollectionBySourceId((prev) => ({ ...prev, [parent.id]: result }))
        return result
      } finally {
        setLoadingSourceId((id) => (id === parent.id ? null : id))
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

  const activeResult = collectionSourceId ? collectionBySourceId[collectionSourceId] : null
  const activeCollectionNodes = activeResult?.nodes ?? []
  const collectionSummary: CollectionExpansionSummary | null = activeResult?.summary ?? null
  const activeCollectionTiers = tiersNeededForCollection(activeCollectionNodes)

  return {
    collectionSourceId,
    groupMode,
    setGroupMode,
    loadingSourceId,
    ensureCollection,
    clearCollection,
    activeCollectionNodes,
    collectionSummary,
    activeCollectionTiers,
  }
}
