import type { TimeScaleMode, ViewportBounds } from '../data/types/timeline'
import { formatYearPlain } from './formatYear'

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
  const newSpan = Math.max(span * factor, 1)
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
  const maxTicks = Math.max(3, Math.floor(plotWidth / minSpacingPx))
  const ticks = computeTimeTicks(viewport, mode, maxTicks)
  if (plotWidth <= 0 || ticks.length <= 1) return ticks

  const kept: number[] = []
  let lastX = -Infinity
  for (const year of ticks) {
    const x = yearToX(year, viewport, plotWidth, mode)
    if (kept.length === 0 || x - lastX >= minSpacingPx) {
      kept.push(year)
      lastX = x
    }
  }
  return kept
}

/** Tick years for the visible viewport (time-based grid). */
export function computeTimeTicks(
  viewport: ViewportBounds,
  mode: TimeScaleMode,
  maxTicks = 12,
): number[] {
  const { timeMin, timeMax } = viewport
  const ticks: number[] = []
  if (mode === 'log') {
    const lo = toLogYear(timeMin)
    const hi = toLogYear(timeMax)
    const step = niceStep((hi - lo) / Math.max(maxTicks, 2))
    const start = Math.ceil(lo / step) * step
    for (let t = start; t <= hi + step * 0.001; t += step) {
      const year = fromLogYear(t)
      if (year >= timeMin - step && year <= timeMax + step) ticks.push(year)
    }
    return ticks
  }
  const span = timeMax - timeMin
  const step = niceStep(span / Math.max(maxTicks, 2))
  const start = Math.ceil(timeMin / step) * step
  for (let y = start; y <= timeMax + step * 0.001; y += step) {
    ticks.push(y)
  }
  return ticks
}

export function centerViewportOn(
  viewport: ViewportBounds,
  year: number,
): ViewportBounds {
  const span = viewport.timeMax - viewport.timeMin
  const half = span / 2
  return { timeMin: year - half, timeMax: year + half }
}

/** Fit viewport to a time interval with padding (e.g. double-tap on a segment). */
export function viewportForTimeRange(
  timeStart: number,
  timeEnd: number,
  paddingFraction = 0.2,
): ViewportBounds {
  const core = Math.max(timeEnd - timeStart, 1)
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

/** Axis labels: spelled-out years when readable; compact only for deep-time spans. */
export function formatAxisTickYear(
  year: number,
  viewport: ViewportBounds,
  mode: TimeScaleMode,
): string {
  const y = Math.round(year)
  if (mode === 'linear') {
    const span = viewport.timeMax - viewport.timeMin
    if (span < 2_000_000) {
      return formatYearPlain(y)
    }
  }
  return formatTickYear(year)
}
