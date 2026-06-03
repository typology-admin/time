import { useCallback, useMemo, useState } from 'react'
import type { ZoomState } from '../../data/types/timeline'
import { buildZoomState } from '../lod/zoomToLod'

const INITIAL_LEVEL = 0.12

export function useZoomState(initialLevel = INITIAL_LEVEL) {
  const [level, setLevel] = useState(initialLevel)

  const zoom: ZoomState = useMemo(() => buildZoomState(level), [level])

  const setZoomLevel = useCallback((next: number) => {
    setLevel(Math.min(1, Math.max(0, next)))
  }, [])

  return { zoom, setZoomLevel }
}
