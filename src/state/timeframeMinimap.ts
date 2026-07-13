import { toLogYear, fromLogYear } from './timeAxis'
import { DEEP_TIME_MIN } from './lod/zoomToLod'
import { presentCalendarYear } from './presentTime'

/** Full-span endpoints for the personal timeframe minimap (log scale). */
export const TIMEFRAME_MINIMAP_MIN = DEEP_TIME_MIN
export const TIMEFRAME_MINIMAP_MAX = presentCalendarYear()
export const TIMEFRAME_SLIDER_STEPS = 1000

export function clampMinimapYear(year: number): number {
  return Math.min(TIMEFRAME_MINIMAP_MAX, Math.max(TIMEFRAME_MINIMAP_MIN, Math.round(year)))
}

export function yearToMinimapPct(year: number): number {
  const lo = toLogYear(TIMEFRAME_MINIMAP_MIN)
  const hi = toLogYear(TIMEFRAME_MINIMAP_MAX)
  const y = clampMinimapYear(year)
  const span = hi - lo
  if (Math.abs(span) < 1e-12) return 0
  return ((toLogYear(y) - lo) / span) * 100
}

export function minimapPctToYear(pct: number): number {
  const lo = toLogYear(TIMEFRAME_MINIMAP_MIN)
  const hi = toLogYear(TIMEFRAME_MINIMAP_MAX)
  const t = lo + (Math.min(100, Math.max(0, pct)) / 100) * (hi - lo)
  return clampMinimapYear(fromLogYear(t))
}

export function yearToSliderStep(year: number): number {
  return Math.round((yearToMinimapPct(year) / 100) * TIMEFRAME_SLIDER_STEPS)
}

export function sliderStepToYear(step: number): number {
  const pct = (step / TIMEFRAME_SLIDER_STEPS) * 100
  return minimapPctToYear(pct)
}
