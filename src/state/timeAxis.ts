import type { TimeScaleMode, ViewportBounds } from '../data/types/timeline'
import { formatCalendarTick, formatYearPlain, isDateSafeYear } from './formatYear'

/** Gregorian calendar length (matches astronomical year fraction). */
export const DAYS_PER_YEAR = 365.25
export const DAY_YEARS = 1 / DAYS_PER_YEAR
export const WEEK_YEARS = 7 / DAYS_PER_YEAR
export const MONTH_YEARS = 1 / 12

/** Smallest pinch-zoom span (~12 hours). */
export const MIN_ZOOM_SPAN_YEARS = DAY_YEARS / 2

export interface GridTick {
  time: number
  major: boolean
}

const MIN_YEAR = -20_000_000_000
const MAX_YEAR = 10_000

/** Signed log10 for deep-time axis (handles BCE / negative years). */
export function toLogYear(year: number): number {
  const y = Math.max(Math.min(year, MAX_YEAR), MIN_YEAR)
  return Math.sign(y) * Math.log10(Math.max(Math.abs(y), 1))
}

export function fromLogYear(t: number): number {
  if (t === 0) return 0
  const sign = Math.sign(t)
  return sign * 10 ** Math.abs(t)
}

export function yearToX(
  year: number,
  viewport: ViewportBounds,
  width: number,
  mode: TimeScaleMode,
): number {
  const { timeMin, timeMax } = viewport
  if (width <= 0) return 0
  if (mode === 'log') {
    const lo = toLogYear(timeMin)
    const hi = toLogYear(timeMax)
    const span = hi - lo
    if (Math.abs(span) < 1e-12) return 0
    return ((toLogYear(year) - lo) / span) * width
  }
  const span = timeMax - timeMin
  if (Math.abs(span) < 1e-12) return 0
  return ((year - timeMin) / span) * width
}

export function xToYear(
  x: number,
  viewport: ViewportBounds,
  width: number,
  mode: TimeScaleMode,
): number {
  const { timeMin, timeMax } = viewport
  if (width <= 0) return timeMin
  const t = Math.min(1, Math.max(0, x / width))
  if (mode === 'log') {
    const lo = toLogYear(timeMin)
    const hi = toLogYear(timeMax)
    return fromLogYear(lo + t * (hi - lo))
  }
  const span = timeMax - timeMin
  return timeMin + t * span
}

export function panViewport(
  viewport: ViewportBounds,
  deltaPx: number,
  width: number,
  mode: TimeScaleMode,
): ViewportBounds {
  if (width <= 0 || deltaPx === 0) return viewport
  const { timeMin, timeMax } = viewport
  if (mode === 'log') {
    const lo = toLogYear(timeMin)
    const hi = toLogYear(timeMax)
    const logSpan = hi - lo
    const shift = (deltaPx / width) * logSpan
    return {
      timeMin: fromLogYear(lo - shift),
      timeMax: fromLogYear(hi - shift),
    }
  }
  const span = timeMax - timeMin
  const shift = (deltaPx / width) * span
  return { timeMin: timeMin - shift, timeMax: timeMax - shift }
}

export function zoomViewportAtX(
  viewport: ViewportBounds,
  x: number,
  width: number,
  mode: TimeScaleMode,
  factor: number,
): ViewportBounds {
  const anchor = xToYear(x, viewport, width, mode)
  const { timeMin, timeMax } = viewport
  if (mode === 'log') {
    const lo = toLogYear(timeMin)
    const hi = toLogYear(timeMax)
    const logSpan = hi - lo
    const newLogSpan = logSpan * factor
    const t = logSpan > 0 ? (toLogYear(anchor) - lo) / logSpan : 0.5
    const newLo = toLogYear(anchor) - newLogSpan * t
    return { timeMin: fromLogYear(newLo), timeMax: fromLogYear(newLo + newLogSpan) }
  }
  const span = timeMax - timeMin
  const newSpan = Math.max(span * factor, MIN_ZOOM_SPAN_YEARS)
  const t = span > 0 ? (anchor - timeMin) / span : 0.5
  return {
    timeMin: anchor - newSpan * t,
    timeMax: anchor + newSpan * (1 - t),
  }
}

function niceStep(rough: number): number {
  if (!Number.isFinite(rough) || rough <= 0) return 1
  const exp = 10 ** Math.floor(Math.log10(rough))
  const f = rough / exp
  if (f <= 1.5) return exp
  if (f <= 3.5) return 2 * exp
  if (f <= 7.5) return 5 * exp
  return 10 * exp
}

/** Axis labels with minimum pixel spacing (avoids overlap on narrow screens). */
export function computeAxisTicks(
  viewport: ViewportBounds,
  mode: TimeScaleMode,
  plotWidth: number,
  minSpacingPx = 56,
): number[] {
  const span = viewport.timeMax - viewport.timeMin
  const midAbs = Math.abs((viewport.timeMin + viewport.timeMax) / 2)
  // Deep-time windows need more breathing room even when the span is small.
  const deepTimeBoost = midAbs >= 1_000_000 || span >= 1_000_000 ? 20 : 0
  const spacing = minSpacingPx + deepTimeBoost
  const maxTicks = Math.max(3, Math.floor(plotWidth / spacing))
  const ticks = computeTimeTicks(viewport, mode, maxTicks)
  if (plotWidth <= 0 || ticks.length <= 1) return ticks

  const kept: number[] = []
  let lastX = -Infinity
  for (const year of ticks) {
    const x = yearToX(year, viewport, plotWidth, mode)
    if (kept.length === 0 || x - lastX >= spacing) {
      kept.push(year)
      lastX = x
    }
  }
  return kept
}

function isMajorTick(time: number, majorStep: number, minorStep: number): boolean {
  if (majorStep <= 0) return true
  const n = time / majorStep
  return Math.abs(n - Math.round(n)) <= (minorStep / majorStep) * 0.55
}

function gridStepsLinear(span: number): { major: number; minor: number } {
  if (span <= DAY_YEARS * 14) {
    return { major: DAY_YEARS, minor: DAY_YEARS / 2 }
  }
  if (span <= MONTH_YEARS * 4) {
    return { major: WEEK_YEARS, minor: DAY_YEARS }
  }
  if (span <= 2.5) {
    return { major: MONTH_YEARS, minor: WEEK_YEARS }
  }
  if (span <= 40) {
    const major = Math.max(1, niceStep(span / 8))
    const minor = major >= 2 ? 1 : MONTH_YEARS
    return { major, minor: Math.min(minor, major) }
  }
  const major = niceStep(span / 10)
  const minor = major / (major >= 10 ? 10 : 5)
  return { major, minor }
}

function generateLinearGridTicks(
  timeMin: number,
  timeMax: number,
  majorStep: number,
  minorStep: number,
): GridTick[] {
  const step = minorStep
  if (step <= 0) return []
  const start = Math.floor(timeMin / step) * step
  const ticks: GridTick[] = []
  const seen = new Set<number>()
  for (let t = start; t <= timeMax + step * 0.5; t += step) {
    if (t < timeMin - step * 0.001) continue
    const key = Math.round(t * 1_000_000)
    if (seen.has(key)) continue
    seen.add(key)
    ticks.push({ time: t, major: isMajorTick(t, majorStep, minorStep) })
  }
  return ticks
}

function generateLogGridTicks(
  timeMin: number,
  timeMax: number,
  maxMajorTicks: number,
): GridTick[] {
  const lo = toLogYear(timeMin)
  const hi = toLogYear(timeMax)
  const majorLogStep = niceStep((hi - lo) / Math.max(maxMajorTicks, 2))
  const minorLogStep = majorLogStep / 5
  const start = Math.ceil(lo / minorLogStep) * minorLogStep
  const ticks: GridTick[] = []
  const seen = new Set<number>()
  for (let t = start; t <= hi + minorLogStep * 0.001; t += minorLogStep) {
    const year = fromLogYear(t)
    if (year < timeMin - minorLogStep || year > timeMax + minorLogStep) continue
    const key = Math.round(t * 1_000_000)
    if (seen.has(key)) continue
    seen.add(key)
    ticks.push({ time: year, major: isMajorTick(t, majorLogStep, minorLogStep) })
  }
  return ticks
}

/** Major + minor vertical grid ticks (ruler-style cm/mm divisions). */
export function computeGridTicks(
  viewport: ViewportBounds,
  mode: TimeScaleMode,
  maxMajorTicks = 12,
): GridTick[] {
  const { timeMin, timeMax } = viewport
  if (mode === 'log') {
    return generateLogGridTicks(timeMin, timeMax, maxMajorTicks)
  }
  const span = timeMax - timeMin
  const { major, minor } = gridStepsLinear(span)
  return generateLinearGridTicks(timeMin, timeMax, major, minor)
}

/** Tick years for the visible viewport (time-based grid). */
export function computeTimeTicks(
  viewport: ViewportBounds,
  mode: TimeScaleMode,
  maxTicks = 12,
): number[] {
  return computeGridTicks(viewport, mode, maxTicks)
    .filter((tick) => tick.major)
    .map((tick) => tick.time)
}

export function centerViewportOn(
  viewport: ViewportBounds,
  year: number,
): ViewportBounds {
  const span = viewport.timeMax - viewport.timeMin
  const half = span / 2
  return { timeMin: year - half, timeMax: year + half }
}

/**
 * Fit viewport to a time interval.
 * `paddingFraction` is extra span on each side of the core range (0.28 ≈ 18% viewport margin).
 */
export function viewportForTimeRange(
  timeStart: number,
  timeEnd: number,
  paddingFraction = 0.2,
): ViewportBounds {
  const core = Math.max(timeEnd - timeStart, 1)
  if (paddingFraction <= 0) {
    return { timeMin: timeStart, timeMax: Math.max(timeEnd, timeStart + 1) }
  }
  const pad = Math.max(core * paddingFraction, core < 50 ? 8 : core * 0.12)
  return { timeMin: timeStart - pad, timeMax: timeEnd + pad }
}

export function formatTickYear(year: number): string {
  const abs = Math.abs(year)
  const sign = year < 0 ? '−' : ''
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1)}G`
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 10_000) return `${sign}${Math.round(abs)}`
  if (abs >= 1_000) return `${sign}${Math.round(abs)}`
  return `${Math.round(year)}`
}

/** Axis labels: spelled-out years when readable; calendar labels below ~2 year spans. */
export function formatAxisTickYear(
  year: number,
  viewport: ViewportBounds,
  mode: TimeScaleMode,
): string {
  const span = viewport.timeMax - viewport.timeMin
  const y = Math.round(year)
  // Deep time: always compact (8.1G / 4.5M). Full digit+BCE strings collide on the axis.
  // Also skip calendar-day labels — JS Date cannot format years beyond ~±271k.
  if (Math.abs(y) >= 1_000_000) {
    return formatTickYear(year)
  }
  if (mode === 'linear' && span <= 2.5 && isDateSafeYear(y)) {
    return formatCalendarTick(year, span)
  }
  if (mode === 'linear' && span < 2_000_000) {
    return formatYearPlain(y)
  }
  return formatTickYear(year)
}
