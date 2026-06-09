import { useEffect, useState } from 'react'
import { demoNodesInViewport, mergeWithDemoNodes } from '../../data/demoNodes'
import { fetchTimelineNodes } from '../../data/queries/fetchTimelineNodes'
import { fetchPersonalNodesInViewport } from '../../data/queries/personalNodes'
import type { TimelineNode, ZoomState, LodTier } from '../../data/types/timeline'

interface TimelineDataState {
  nodes: TimelineNode[]
  loading: boolean
  error: string | null
}

export function useTimelineData(
  zoom: ZoomState,
  ownerId?: string | null,
  refreshKey = 0,
  lodTiersOverride?: LodTier[],
): TimelineDataState {
  const [state, setState] = useState<TimelineDataState>({
    nodes: [],
    loading: false,
    error: null,
  })

  const { viewport, activeLodTiers, level } = zoom
  const lodTiers = lodTiersOverride ?? activeLodTiers
  const lodKey = lodTiers.join(',')
  const viewportKey = `${viewport.timeMin}:${viewport.timeMax}`

  useEffect(() => {
    let cancelled = false
    async function load() {
      setState((s) => ({ ...s, loading: true, error: null }))
      try {
        const remote = await fetchTimelineNodes({ viewport, lodTiers })
        let nodes = mergeWithDemoNodes(remote, viewport)
        if (ownerId) {
          const personal = await fetchPersonalNodesInViewport(
            ownerId,
            viewport.timeMin,
            viewport.timeMax,
            lodTiers,
          )
          if (personal.length) {
            const seen = new Set(nodes.map((n) => n.id))
            nodes = [...nodes, ...personal.filter((n) => !seen.has(n.id))]
          }
        }
        if (!cancelled) setState({ nodes, loading: false, error: null })
      } catch (err) {
        if (!cancelled) {
          let message = 'Failed to load timeline'
          if (err instanceof Error) message = err.message
          else if (typeof err === 'object' && err !== null && 'message' in err) {
            message = String((err as { message: unknown }).message)
          }
          setState({
            nodes: demoNodesInViewport(viewport),
            loading: false,
            error: message,
          })
        }
      }
    }
    void load()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- lodKey/viewportKey are stable serialisations
  }, [lodKey, viewportKey, level, ownerId, refreshKey])

  return state
}
