import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ViewportBounds, ZoomState } from '../../data/types/timeline'
import { zoomLevelToLodTiers, zoomLevelToScaleMode, zoomLevelToViewport } from '../lod/zoomToLod'
import { clampViewport, parseViewportHash, serializeViewportHash } from '../viewportHash'
import { panViewport, zoomViewportAtX } from '../timeAxis'

const INITIAL_LEVEL = 0.12
const MIN_ZOOM_FACTOR = 0.65
const MAX_ZOOM_FACTOR = 1.45

function readInitialState(): { level: number; viewport: ViewportBounds } {
  const fromHash = typeof window !== 'undefined' ? parseViewportHash(window.location.hash) : null
  const level = fromHash?.level ?? INITIAL_LEVEL
  const viewport = clampViewport(fromHash?.viewport ?? zoomLevelToViewport(level))
  return { level, viewport }
}

export function useTimelineNavigation() {
  const initial = useRef(readInitialState()).current
  const [level, setLevel] = useState(initial.level)
  const [viewport, setViewport] = useState<ViewportBounds>(initial.viewport)
  const hashReady = useRef(false)

  const scaleMode = zoomLevelToScaleMode(level)
  const activeLodTiers = zoomLevelToLodTiers(level)

  const zoom: ZoomState = useMemo(
    () => ({
      level,
      scaleMode,
      viewport,
      activeLodTiers,
    }),
    [level, scaleMode, viewport, activeLodTiers],
  )

  const setZoomLevel = useCallback((next: number) => {
    const clamped = Math.min(1, Math.max(0, next))
    setLevel(clamped)
    setViewport((prev) => {
      const target = zoomLevelToViewport(clamped)
      const span = target.timeMax - target.timeMin
      const prevSpan = prev.timeMax - prev.timeMin
      const center = (prev.timeMin + prev.timeMax) / 2

      // Keep focal point when refining/coarsening; full deep view uses canonical range
      if (prevSpan > 1e9 && span > 1e8) {
        return clampViewport(target)
      }

      return clampViewport({
        timeMin: center - span / 2,
        timeMax: center + span / 2,
      })
    })
  }, [])

  const panByPixels = useCallback(
    (deltaPx: number, width: number) => {
      setViewport((v) => clampViewport(panViewport(v, deltaPx, width, scaleMode)))
    },
    [scaleMode],
  )

  const zoomAtPointer = useCallback(
    (x: number, width: number, wheelDelta: number) => {
      const factor =
        wheelDelta < 0
          ? Math.max(MIN_ZOOM_FACTOR, 1 / MAX_ZOOM_FACTOR)
          : Math.min(MAX_ZOOM_FACTOR, 1 / MIN_ZOOM_FACTOR)
      setViewport((v) => clampViewport(zoomViewportAtX(v, x, width, scaleMode, factor)))
    },
    [scaleMode],
  )

  useEffect(() => {
    if (!hashReady.current) {
      hashReady.current = true
      return
    }
    const next = serializeViewportHash(level, viewport)
    if (window.location.hash !== next) {
      window.history.replaceState(null, '', next)
    }
  }, [level, viewport])

  return { zoom, setZoomLevel, panByPixels, zoomAtPointer }
}
