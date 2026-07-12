import { useEffect, useState } from 'react'
import { demoNodesInViewport, mergeWithDemoNodes } from '../../data/demoNodes'
import { fetchTimelineNodes } from '../../data/queries/fetchTimelineNodes'
import { fetchPersonalNodesInViewport } from '../../data/queries/personalNodes'
import type { TimelineNode, ZoomState, LodTier } from '../../data/types/timeline'
import { expandViewportForFetch } from '../effectiveNodeTime'
import { isSubYearSnap } from '../lod/zoomSnaps'
import { useSubYearPulse } from './useSubYearPulse'

interface TimelineDataState {
  nodes: TimelineNode[]
  loading: boolean
  error: string | null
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

  useEffect(() => {
    let cancelled = false
    async function load() {
      setState((s) => ({ ...s, loading: true, error: null }))
      try {
        const remote = await fetchTimelineNodes({ viewport, lodTiers })
        let nodes = mergeWithDemoNodes(remote, viewport)
        if (ownerId) {
          const fetchViewport = expandViewportForFetch(viewport)
          const personal = await fetchPersonalNodesInViewport(
            ownerId,
            fetchViewport.timeMin,
            fetchViewport.timeMax,
            lodTiers,
          )
          if (personal.length) {
            const seen = new Set(nodes.map((n) => n.id))
            nodes = [...nodes, ...personal.filter((n) => !seen.has(n.id))]
          }
        }
        if (isSubYearSnap(snapIndex)) {
          nodes = mergePulseNodes(nodes, pulse.newsNodes)
          nodes = mergePulseNodes(nodes, pulse.weatherNodes)
        }
        if (!cancelled) setState({ nodes, loading: false, error: null })
      } catch (err) {
        if (!cancelled) {
          let message = 'Failed to load timeline'
          if (err instanceof Error) message = err.message
          else if (typeof err === 'object' && err !== null && 'message' in err) {
            message = String((err as { message: unknown }).message)
          }
          let nodes = demoNodesInViewport(viewport)
          if (isSubYearSnap(snapIndex)) {
            nodes = mergePulseNodes(nodes, pulse.newsNodes)
            nodes = mergePulseNodes(nodes, pulse.weatherNodes)
          }
          setState({ nodes, loading: false, error: message })
        }
      }
    }
    void load()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- lodKey/viewportKey/pulseKey are stable serialisations
  }, [lodKey, viewportKey, level, ownerId, refreshKey, snapIndex, pulseKey])

  return state
}
