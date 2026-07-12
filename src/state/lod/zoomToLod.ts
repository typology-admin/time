import type { LodTier, TimeScaleMode, ViewportBounds } from '../../data/types/timeline'
import { presentCalendarYear, presentFractionalYear } from '../presentTime'
import { LOD_TIERS } from './tiers'

/** Deep-time span (years): Big Bang → present, on astronomical year axis. */
export const DEEP_TIME_MIN = -13_800_000_000
export const HUMAN_TIME_MIN = -10_000

/** @deprecated Use presentCalendarYear() — evaluated once at module load. */
export const PRESENT_YEAR = presentCalendarYear()

export { presentCalendarYear, presentFractionalYear } from '../presentTime'

const LOG_THRESHOLD = 0.35
const FULL_DEEP_VIEW_MAX_LEVEL = 0.28

/** Narrowest window at slider max (human lifetime scale). */
const MIN_VISIBLE_SPAN_YEARS = 40

/** All LOD rows are shown at once; zoom only changes time scale / viewport. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- API contract; level-based filtering planned
export function zoomLevelToLodTiers(_level: number): LodTier[] {
  return [...LOD_TIERS]
}

export function zoomLevelToScaleMode(level: number): TimeScaleMode {
  return level < LOG_THRESHOLD ? 'log' : 'linear'
}

/**
 * Viewport in years. Higher zoom level = narrower visible span (events draw larger).
 * Slider left = zoomed out (cosmic), slider right = zoomed in (lifetimes).
 */
export function zoomLevelToViewport(level: number): ViewportBounds {
  const t = Math.min(1, Math.max(0, level))

  if (t <= FULL_DEEP_VIEW_MAX_LEVEL) {
    return { timeMin: DEEP_TIME_MIN, timeMax: presentFractionalYear() }
  }

  const maxSpan = presentFractionalYear() - DEEP_TIME_MIN
  const u = (t - FULL_DEEP_VIEW_MAX_LEVEL) / (1 - FULL_DEEP_VIEW_MAX_LEVEL)
  const logMax = Math.log10(maxSpan)
  const logMin = Math.log10(MIN_VISIBLE_SPAN_YEARS)
  const visibleSpan = 10 ** (logMax + (logMin - logMax) * u ** 1.15)
  const timeMin = presentFractionalYear() - visibleSpan

  return {
    timeMin: Math.max(DEEP_TIME_MIN, timeMin),
    timeMax: presentFractionalYear(),
  }
}

export function buildZoomState(level: number) {
  return {
    level,
    scaleMode: zoomLevelToScaleMode(level),
    viewport: zoomLevelToViewport(level),
    activeLodTiers: zoomLevelToLodTiers(level),
  }
}
