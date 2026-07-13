import { useCallback, useMemo, useState } from 'react'
import type { ViewportBounds, ZoomState } from '../../data/types/timeline'
import { presentFractionalYear } from '../presentTime'
import { zoomLevelToLodTiers } from '../lod/zoomToLod'
import {
  SNAP_COUNT,
  levelFromSnapIndex,
  scaleModeForSnap,
  snapIndexFromLevel,
  snapIndexForSpan,
  viewportForSnap,
  ZOOM_SNAPS,
} from '../lod/zoomSnaps'
import { defaultAppViewport } from '../lod/defaultViewport'
import { clampViewport, parseAppHash } from '../viewportHash'
import { centerViewportOn, panViewport, viewportForTimeRange, zoomViewportAtX } from '../timeAxis'

function readInitialState(): { snapIndex: number; viewport: ViewportBounds } {
  const fromHash = typeof window !== 'undefined' ? parseAppHash(window.location.hash) : null
  if (fromHash?.level != null) {
    const snapIndex = snapIndexFromLevel(fromHash.level)
    return {
      snapIndex,
      viewport: clampViewport(fromHash.viewport ?? viewportForSnap(snapIndex)),
    }
  }
  const width = typeof window !== 'undefined' ? window.innerWidth : 1024
  const defaults = defaultAppViewport(width)
  return {
    snapIndex: defaults.snapIndex,
    viewport: clampViewport(defaults.viewport),
  }
}

export function useTimelineNavigation() {
  const [snapIndex, setSnapIndex] = useState(() => readInitialState().snapIndex)
  const [viewport, setViewport] = useState<ViewportBounds>(() => readInitialState().viewport)
  const level = levelFromSnapIndex(snapIndex)
  const scaleMode = scaleModeForSnap(snapIndex)
  const activeLodTiers = zoomLevelToLodTiers(level)

  const zoom: ZoomState = useMemo(
    () => ({
      level,
      snapIndex,
      snapLabel: ZOOM_SNAPS[snapIndex].label,
      scaleMode,
      viewport,
      activeLodTiers,
    }),
    [level, snapIndex, scaleMode, viewport, activeLodTiers],
  )

  const applySnap = useCallback((index: number, centerYear?: number) => {
    const i = Math.min(SNAP_COUNT - 1, Math.max(0, index))
    setSnapIndex(i)
    setViewport((v) => {
      const center = centerYear ?? (v.timeMin + v.timeMax) / 2
      return clampViewport(viewportForSnap(i, center))
    })
  }, [])

  const setZoomLevel = useCallback((next: number) => {
    applySnap(snapIndexFromLevel(next))
  }, [applySnap])

  const panByPixels = useCallback(
    (deltaPx: number, width: number) => {
      setViewport((v) => clampViewport(panViewport(v, deltaPx, width, scaleMode)))
    },
    [scaleMode],
  )

  const zoomAtPointer = useCallback(
    (_x: number, _width: number, wheelDelta: number) => {
      setSnapIndex((prev) => {
        const next = wheelDelta < 0
          ? Math.min(SNAP_COUNT - 1, prev + 1)
          : Math.max(0, prev - 1)
        setViewport((v) => {
          const center = (v.timeMin + v.timeMax) / 2
          return clampViewport(viewportForSnap(next, center))
        })
        return next
      })
    },
    [],
  )

  const centerOnYear = useCallback((year: number) => {
    setViewport((v) => clampViewport(centerViewportOn(v, year)))
  }, [])

  const jumpToNow = useCallback(() => {
    applySnap(snapIndex, presentFractionalYear())
  }, [applySnap, snapIndex])

  const zoomToDeepTime = useCallback(() => {
    applySnap(0)
  }, [applySnap])

  const zoomInCenter = useCallback(() => {
    applySnap(Math.min(SNAP_COUNT - 1, snapIndex + 1))
  }, [applySnap, snapIndex])

  const zoomOutCenter = useCallback(() => {
    applySnap(Math.max(0, snapIndex - 1))
  }, [applySnap, snapIndex])

  const zoomToTimeRange = useCallback((timeStart: number, timeEnd: number) => {
    const next = clampViewport(viewportForTimeRange(timeStart, timeEnd))
    setViewport(next)
    setSnapIndex(snapIndexForSpan(next.timeMax - next.timeMin))
  }, [])

  const pinchZoomAt = useCallback(
    (x: number, width: number, scaleFactor: number) => {
      if (!Number.isFinite(scaleFactor) || scaleFactor <= 0) return
      setViewport((v) => {
        const next = clampViewport(zoomViewportAtX(v, x, width, scaleMode, scaleFactor))
        setSnapIndex(snapIndexForSpan(next.timeMax - next.timeMin))
        return next
      })
    },
    [scaleMode],
  )

  return {
    zoom,
    setZoomLevel,
    panByPixels,
    zoomAtPointer,
    pinchZoomAt,
    centerOnYear,
    jumpToNow,
    zoomToDeepTime,
    zoomInCenter,
    zoomOutCenter,
    zoomToTimeRange,
  }
}
