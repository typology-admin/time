import { useEffect, useRef, useState } from 'react'
import { demoNodesInViewport, loadDemoCatalog, mergeWithDemoNodes } from '../../data/demoNodes'
import { fetchTimelineNodes } from '../../data/queries/fetchTimelineNodes'
import { fetchPersonalNodesInViewport } from '../../data/queries/personalNodes'
import type { TimelineNode, ZoomState, LodTier, ViewportBounds } from '../../data/types/timeline'
import { expandViewportForFetch } from '../effectiveNodeTime'
import { isSubYearSnap } from '../lod/zoomSnaps'
import { useSubYearPulse } from './useSubYearPulse'

interface TimelineDataState {
  nodes: TimelineNode[]
  loading: boolean
  error: string | null
}

const FETCH_DEBOUNCE_MS = 160
const VIEWPORT_PAD_RATIO = 0.75

interface ViewportFetchCache {
  lodKey: string
  ownerId: string | null | undefined
  timeMin: number
  timeMax: number
  remote: TimelineNode[]
}

let fetchCache: ViewportFetchCache | null = null

function containsViewport(
  cache: ViewportFetchCache,
  viewport: ViewportBounds,
  lodKey: string,
  ownerId: string | null | undefined,
): boolean {
  return (
    cache.lodKey === lodKey &&
    cache.ownerId === ownerId &&
    viewport.timeMin >= cache.timeMin &&
    viewport.timeMax <= cache.timeMax
  )
}

function paddedFetchViewport(viewport: ViewportBounds): ViewportBounds {
  const expanded = expandViewportForFetch(viewport)
  const span = Math.max(expanded.timeMax - expanded.timeMin, 1)
  const pad = span * VIEWPORT_PAD_RATIO
  return {
    timeMin: expanded.timeMin - pad,
    timeMax: expanded.timeMax + pad,
  }
}

function mergePulseNodes(base: TimelineNode[], pulse: TimelineNode[]): TimelineNode[] {
  if (!pulse.length) return base
  const seen = new Set(base.map((n) => n.id))
  const extras = pulse.filter((n) => !seen.has(n.id))
  return extras.length ? [...base, ...extras] : base
}

export function useTimelineData(
  zoom: ZoomState,
  ownerId?: string | null,
  refreshKey = 0,
  lodTiersOverride?: LodTier[],
  locale = 'en',
): TimelineDataState {
  const [state, setState] = useState<TimelineDataState>({
    nodes: [],
    loading: false,
    error: null,
  })

  const { viewport, activeLodTiers, level, snapIndex } = zoom
  const lodTiers = lodTiersOverride ?? activeLodTiers
  const lodKey = lodTiers.join(',')
  const viewportKey = `${viewport.timeMin}:${viewport.timeMax}`
  const pulse = useSubYearPulse(viewport, snapIndex, locale)
  const pulseKey = [...pulse.newsNodes, ...pulse.weatherNodes].map((n) => n.id).join(',')
  const fetchedOnceRef = useRef(false)
  const prevLodKeyRef = useRef(lodKey)
  const prevRefreshRef = useRef(refreshKey)

  useEffect(() => {
    let cancelled = false

    const applyNodes = (remote: TimelineNode[]) => {
      let nodes = mergeWithDemoNodes(remote, viewport)
      if (isSubYearSnap(snapIndex)) {
        nodes = mergePulseNodes(nodes, pulse.newsNodes)
        nodes = mergePulseNodes(nodes, pulse.weatherNodes)
      }
      if (!cancelled) setState({ nodes, loading: false, error: null })
    }

    const applyDemoFallback = (message: string | null, loading: boolean) => {
      let nodes = demoNodesInViewport(viewport)
      if (isSubYearSnap(snapIndex)) {
        nodes = mergePulseNodes(nodes, pulse.newsNodes)
        nodes = mergePulseNodes(nodes, pulse.weatherNodes)
      }
      if (!cancelled) setState({ nodes, loading, error: message })
    }

    const lodChanged = prevLodKeyRef.current !== lodKey
    const refreshChanged = prevRefreshRef.current !== refreshKey
    prevLodKeyRef.current = lodKey
    prevRefreshRef.current = refreshKey
    if (refreshChanged) fetchCache = null

    if (fetchCache && containsViewport(fetchCache, viewport, lodKey, ownerId)) {
      applyNodes(fetchCache.remote)
      return () => {
        cancelled = true
      }
    }

    if (fetchCache && fetchCache.lodKey === lodKey && fetchCache.ownerId === ownerId) {
      applyNodes(fetchCache.remote)
    } else {
      applyDemoFallback(null, !fetchedOnceRef.current)
    }

    const delay =
      fetchedOnceRef.current && !lodChanged && !refreshChanged ? FETCH_DEBOUNCE_MS : 0

    const run = async () => {
      try {
        await loadDemoCatalog()
        if (cancelled) return
        if (fetchCache && containsViewport(fetchCache, viewport, lodKey, ownerId)) {
          applyNodes(fetchCache.remote)
          return
        }

        const fetchViewport = paddedFetchViewport(viewport)
        const remote = await fetchTimelineNodes({ viewport: fetchViewport, lodTiers })
        let merged = remote
        if (ownerId) {
          const personal = await fetchPersonalNodesInViewport(
            ownerId,
            fetchViewport.timeMin,
            fetchViewport.timeMax,
            lodTiers,
          )
          if (personal.length) {
            const seen = new Set(merged.map((n) => n.id))
            merged = [...merged, ...personal.filter((n) => !seen.has(n.id))]
          }
        }
        fetchCache = {
          lodKey,
          ownerId,
          timeMin: fetchViewport.timeMin,
          timeMax: fetchViewport.timeMax,
          remote: merged,
        }
        fetchedOnceRef.current = true
        if (!cancelled) applyNodes(merged)
      } catch (err) {
        if (cancelled) return
        let message = 'Failed to load timeline'
        if (err instanceof Error) message = err.message
        else if (typeof err === 'object' && err !== null && 'message' in err) {
          message = String((err as { message: unknown }).message)
        }
        applyDemoFallback(message, false)
      }
    }

    const timer = window.setTimeout(() => {
      void run()
    }, delay)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- lodKey/viewportKey/pulseKey are stable serialisations
  }, [lodKey, viewportKey, level, ownerId, refreshKey, snapIndex, pulseKey])

  return state
}
