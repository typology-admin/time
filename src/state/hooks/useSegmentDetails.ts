import { useCallback, useRef, useState } from 'react'
import type { SegmentDetailEvent } from '../../data/segmentDetails'
import { loadSegmentDetails, segmentParentId } from '../../data/segmentDetails'
import type { TimelineNode } from '../../data/types/timeline'

/** Bump when Wikidata detail parsing rules change (invalidates in-memory cache). */
const DETAILS_CACHE_GENERATION = 6

export function useSegmentDetails() {
  const cacheRef = useRef<Map<string, SegmentDetailEvent[]>>(new Map())
  const [detailsByParentId, setDetailsByParentId] = useState<Record<string, SegmentDetailEvent[]>>({})
  const [loadingParentId, setLoadingParentId] = useState<string | null>(null)

  const ensureDetails = useCallback(async (parent: TimelineNode) => {
    const cacheKey = `${DETAILS_CACHE_GENERATION}:${parent.id}`
    const cached = cacheRef.current.get(cacheKey)
    if (cached) {
      setDetailsByParentId((prev) =>
        prev[parent.id] === cached ? prev : { ...prev, [parent.id]: cached },
      )
      return cached
    }

    setLoadingParentId(parent.id)
    try {
      const events = await loadSegmentDetails(parent)
      cacheRef.current.set(cacheKey, events)
      setDetailsByParentId((prev) => ({ ...prev, [parent.id]: events }))
      return events
    } finally {
      setLoadingParentId((id) => (id === parent.id ? null : id))
    }
  }, [])

  const clearDetailsFor = useCallback((parentId: string) => {
    setDetailsByParentId((prev) => {
      if (!(parentId in prev)) return prev
      const next = { ...prev }
      delete next[parentId]
      return next
    })
  }, [])

  const detailsForParent = useCallback(
    (parentId: string | null): SegmentDetailEvent[] => {
      if (!parentId) return []
      return detailsByParentId[parentId] ?? []
    },
    [detailsByParentId],
  )

  const resolveParent = useCallback(
    (node: TimelineNode, nodes: TimelineNode[]) => {
      const parentKey = segmentParentId(node)
      return nodes.find((n) => n.id === parentKey) ?? node
    },
    [],
  )

  return {
    detailsByParentId,
    loadingParentId,
    ensureDetails,
    clearDetailsFor,
    detailsForParent,
    resolveParent,
  }
}
