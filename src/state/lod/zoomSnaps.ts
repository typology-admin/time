import type { TimeScaleMode, ViewportBounds } from '../../data/types/timeline'
import { DEEP_TIME_MIN, PRESENT_YEAR } from './zoomToLod'
import { zoomLevelToLodTiers } from './zoomToLod'

export interface ZoomSnap {
  key: string
  label: string
  /** Visible span in years (anchored at present unless full deep). */
  spanYears: number
  scaleMode: TimeScaleMode
}

export const ZOOM_SNAPS: readonly ZoomSnap[] = [
  { key: 'billions', label: 'Billions', spanYears: PRESENT_YEAR - DEEP_TIME_MIN, scaleMode: 'log' },
  { key: 'millions', label: 'Millions', spanYears: 250_000_000, scaleMode: 'log' },
  { key: 'thousands', label: 'Thousands', spanYears: 25_000, scaleMode: 'linear' },
  { key: 'hundreds', label: 'Hundreds', spanYears: 650, scaleMode: 'linear' },
  { key: 'tens', label: 'Tens', spanYears: 90, scaleMode: 'linear' },
  { key: 'years', label: 'Years', spanYears: 18, scaleMode: 'linear' },
] as const

export const SNAP_COUNT = ZOOM_SNAPS.length

export function snapIndexFromLevel(level: number): number {
  const clamped = Math.min(1, Math.max(0, level))
  return Math.round(clamped * (SNAP_COUNT - 1))
}

export function levelFromSnapIndex(index: number): number {
  const i = Math.min(SNAP_COUNT - 1, Math.max(0, index))
  return SNAP_COUNT <= 1 ? 0 : i / (SNAP_COUNT - 1)
}

export function viewportForSnap(
  index: number,
  centerYear = PRESENT_YEAR,
): ViewportBounds {
  const snap = ZOOM_SNAPS[Math.min(SNAP_COUNT - 1, Math.max(0, index))]
  if (snap.key === 'billions') {
    return { timeMin: DEEP_TIME_MIN, timeMax: PRESENT_YEAR }
  }
  const half = snap.spanYears / 2
  return {
    timeMin: centerYear - half,
    timeMax: centerYear + half,
  }
}

export function scaleModeForSnap(index: number): TimeScaleMode {
  return ZOOM_SNAPS[Math.min(SNAP_COUNT - 1, Math.max(0, index))].scaleMode
}

export function nearestSnapIndex(viewport: ViewportBounds): number {
  const span = viewport.timeMax - viewport.timeMin
  let best = 0
  let bestDiff = Infinity
  for (let i = 0; i < SNAP_COUNT; i++) {
    const target = ZOOM_SNAPS[i].spanYears
    const diff = Math.abs(Math.log10(span) - Math.log10(target))
    if (diff < bestDiff) {
      bestDiff = diff
      best = i
    }
  }
  return best
}

export function snapIndexForSpan(spanYears: number): number {
  return nearestSnapIndex({
    timeMin: PRESENT_YEAR - spanYears,
    timeMax: PRESENT_YEAR,
  })
}

export function buildSnapZoomState(snapIndex: number, viewport?: ViewportBounds) {
  const i = Math.min(SNAP_COUNT - 1, Math.max(0, snapIndex))
  const level = levelFromSnapIndex(i)
  return {
    level,
    snapIndex: i,
    snapLabel: ZOOM_SNAPS[i].label,
    scaleMode: scaleModeForSnap(i),
    viewport: viewport ?? viewportForSnap(i),
    activeLodTiers: zoomLevelToLodTiers(level),
  }
}
