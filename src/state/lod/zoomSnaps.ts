import type { TimeScaleMode, ViewportBounds } from '../../data/types/timeline'
import { presentFractionalYear } from '../presentTime'
import { DEEP_TIME_MIN } from './zoomToLod'
import { zoomLevelToLodTiers } from './zoomToLod'

export interface ZoomSnap {
  key: string
  label: string
  /** Visible span in years (anchored at present unless full deep). */
  spanYears: number
  scaleMode: TimeScaleMode
}

const PRESENT = presentFractionalYear()
const DEEP_SPAN = PRESENT - DEEP_TIME_MIN

export const ZOOM_SNAPS: readonly ZoomSnap[] = [
  { key: 'billions', label: 'Billions', spanYears: DEEP_SPAN, scaleMode: 'log' },
  { key: 'millions', label: 'Millions', spanYears: 250_000_000, scaleMode: 'log' },
  { key: 'thousands', label: 'Thousands', spanYears: 25_000, scaleMode: 'linear' },
  { key: 'hundreds', label: 'Hundreds', spanYears: 650, scaleMode: 'linear' },
  { key: 'tens', label: 'Tens', spanYears: 90, scaleMode: 'linear' },
  { key: 'years', label: 'Years', spanYears: 18, scaleMode: 'linear' },
  { key: 'months', label: 'Months', spanYears: 1, scaleMode: 'linear' },
  { key: 'weeks', label: 'Weeks', spanYears: 90 / 365.25, scaleMode: 'linear' },
  { key: 'days', label: 'Days', spanYears: 21 / 365.25, scaleMode: 'linear' },
] as const

export const SNAP_COUNT = ZOOM_SNAPS.length

export function isSubYearSnap(index: number): boolean {
  const key = ZOOM_SNAPS[Math.min(SNAP_COUNT - 1, Math.max(0, index))]?.key
  return key === 'months' || key === 'weeks' || key === 'days'
}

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
  centerYear = presentFractionalYear(),
): ViewportBounds {
  const snap = ZOOM_SNAPS[Math.min(SNAP_COUNT - 1, Math.max(0, index))]
  if (snap.key === 'billions') {
    return { timeMin: DEEP_TIME_MIN, timeMax: presentFractionalYear() }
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
  const now = presentFractionalYear()
  return nearestSnapIndex({
    timeMin: now - spanYears,
    timeMax: now,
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
