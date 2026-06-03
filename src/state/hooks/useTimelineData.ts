import { useEffect, useState } from 'react'
import { demoNodesInViewport, mergeWithDemoNodes } from '../../data/demoNodes'
import { fetchTimelineNodes } from '../../data/queries/fetchTimelineNodes'
import type { TimelineNode, ZoomState } from '../../data/types/timeline'

interface TimelineDataState {
  nodes: TimelineNode[]
  loading: boolean
  error: string | null
}

export function useTimelineData(zoom: ZoomState): TimelineDataState {
  const [state, setState] = useState<TimelineDataState>({
    nodes: [],
    loading: false,
    error: null,
  })

  const { viewport, activeLodTiers, level } = zoom
  const lodKey = activeLodTiers.join(',')
  const viewportKey = `${viewport.timeMin}:${viewport.timeMax}`

  useEffect(() => {
    let cancelled = false
    async function load() {
      setState((s) => ({ ...s, loading: true, error: null }))
      try {
        const remote = await fetchTimelineNodes({ viewport, lodTiers: activeLodTiers })
        const nodes = mergeWithDemoNodes(remote, viewport)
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
  }, [lodKey, viewportKey, level])

  return state
}
