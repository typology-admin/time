import type { TimelineNode, ViewportBounds, TimeScaleMode } from './types/timeline'
import { segmentDetailSlug } from './segmentDetails'
import { xToYear } from '../state/timeAxis'

export type TimeflowUnit = 'population_millions' | 'activity_count' | 'valuation_billions'

export interface TimeflowPoint {
  year: number
  value: number
}

export interface TimeflowSeries {
  slug: string
  qid?: string
  unit: TimeflowUnit
  /** Human-readable quantity label for tooltips / future UI. */
  quantityLabel: string
  points: TimeflowPoint[]
  minPx?: number
  maxPx?: number
}

export interface FlowBucket {
  start: number
  end: number
  value: number
}

const DEFAULT_MIN_PX = 6
const DEFAULT_MAX_PX = 28

/** Approximate empire / state population (millions). */
const EMPIRE_POPULATION_SERIES: Record<string, TimeflowPoint[]> = {
  roman: [
    { year: -510, value: 0.8 },
    { year: -300, value: 2.5 },
    { year: -200, value: 4 },
    { year: -100, value: 6 },
    { year: -50, value: 8 },
    { year: 0, value: 25 },
    { year: 14, value: 45 },
    { year: 117, value: 70 },
    { year: 180, value: 65 },
    { year: 250, value: 55 },
    { year: 300, value: 50 },
    { year: 395, value: 45 },
    { year: 476, value: 22 },
  ],
  han: [
    { year: -206, value: 20 },
    { year: -100, value: 35 },
    { year: 0, value: 48 },
    { year: 100, value: 58 },
    { year: 150, value: 60 },
    { year: 200, value: 55 },
    { year: 220, value: 40 },
  ],
  mongol: [
    { year: 1206, value: 2 },
    { year: 1227, value: 15 },
    { year: 1250, value: 45 },
    { year: 1279, value: 110 },
    { year: 1300, value: 95 },
    { year: 1350, value: 70 },
    { year: 1400, value: 40 },
  ],
  british: [
    { year: 1600, value: 2 },
    { year: 1700, value: 8 },
    { year: 1800, value: 25 },
    { year: 1850, value: 80 },
    { year: 1900, value: 250 },
    { year: 1920, value: 380 },
    { year: 1945, value: 420 },
    { year: 1960, value: 400 },
    { year: 1997, value: 350 },
  ],
  ottoman: [
    { year: 1299, value: 3 },
    { year: 1453, value: 12 },
    { year: 1550, value: 22 },
    { year: 1600, value: 28 },
    { year: 1683, value: 30 },
    { year: 1800, value: 26 },
    { year: 1900, value: 22 },
    { year: 1922, value: 15 },
  ],
  qing: [
    { year: 1644, value: 80 },
    { year: 1750, value: 200 },
    { year: 1800, value: 300 },
    { year: 1850, value: 400 },
    { year: 1900, value: 450 },
    { year: 1912, value: 350 },
  ],
  byzantine: [
    { year: 330, value: 12 },
    { year: 500, value: 22 },
    { year: 600, value: 28 },
    { year: 800, value: 18 },
    { year: 1000, value: 20 },
    { year: 1200, value: 14 },
    { year: 1453, value: 5 },
  ],
  'holy-roman': [
    { year: 800, value: 4 },
    { year: 1000, value: 8 },
    { year: 1200, value: 12 },
    { year: 1400, value: 15 },
    { year: 1600, value: 18 },
    { year: 1800, value: 22 },
    { year: 1806, value: 12 },
  ],
}

/** Cultural / music activity proxies (notable works, bands, or active figures). */
const ACTIVITY_SERIES: Record<string, TimeflowPoint[]> = {
  impressionism: [
    { year: 1860, value: 2 },
    { year: 1863, value: 5 },
    { year: 1867, value: 8 },
    { year: 1874, value: 18 },
    { year: 1877, value: 28 },
    { year: 1880, value: 38 },
    { year: 1886, value: 48 },
    { year: 1890, value: 42 },
    { year: 1895, value: 30 },
  ],
  'post-impression': [
    { year: 1880, value: 4 },
    { year: 1886, value: 10 },
    { year: 1890, value: 18 },
    { year: 1895, value: 28 },
    { year: 1900, value: 35 },
    { year: 1905, value: 30 },
    { year: 1910, value: 22 },
  ],
  punk: [
    { year: 1974, value: 3 },
    { year: 1976, value: 12 },
    { year: 1977, value: 28 },
    { year: 1978, value: 45 },
    { year: 1979, value: 62 },
    { year: 1980, value: 75 },
    { year: 1982, value: 82 },
    { year: 1984, value: 68 },
    { year: 1986, value: 50 },
    { year: 1990, value: 35 },
  ],
  'romantic-music': [
    { year: 1800, value: 6 },
    { year: 1810, value: 14 },
    { year: 1820, value: 28 },
    { year: 1830, value: 42 },
    { year: 1840, value: 55 },
    { year: 1850, value: 58 },
    { year: 1860, value: 48 },
    { year: 1870, value: 35 },
  ],
  'classical-music': [
    { year: 1750, value: 8 },
    { year: 1770, value: 22 },
    { year: 1780, value: 38 },
    { year: 1790, value: 48 },
    { year: 1800, value: 52 },
    { year: 1810, value: 42 },
    { year: 1820, value: 30 },
  ],
  baroque: [
    { year: 1600, value: 5 },
    { year: 1650, value: 12 },
    { year: 1700, value: 28 },
    { year: 1720, value: 42 },
    { year: 1750, value: 48 },
    { year: 1770, value: 30 },
  ],
  'baroque-music': [
    { year: 1600, value: 4 },
    { year: 1680, value: 18 },
    { year: 1720, value: 38 },
    { year: 1750, value: 45 },
    { year: 1770, value: 28 },
  ],
  jazz: [
    { year: 1900, value: 2 },
    { year: 1920, value: 8 },
    { year: 1930, value: 22 },
    { year: 1940, value: 38 },
    { year: 1950, value: 52 },
    { year: 1960, value: 48 },
    { year: 1970, value: 35 },
  ],
  renaissance: [
    { year: 1400, value: 4 },
    { year: 1450, value: 10 },
    { year: 1500, value: 22 },
    { year: 1550, value: 38 },
    { year: 1600, value: 45 },
    { year: 1650, value: 30 },
  ],
  romantic: [
    { year: 1780, value: 4 },
    { year: 1800, value: 12 },
    { year: 1820, value: 28 },
    { year: 1840, value: 42 },
    { year: 1860, value: 38 },
    { year: 1880, value: 25 },
  ],
}

const SERIES_BY_SLUG: Record<string, TimeflowSeries> = {}
const SERIES_BY_QID: Record<string, TimeflowSeries> = {}

function registerSeries(
  slug: string,
  qid: string | undefined,
  unit: TimeflowUnit,
  quantityLabel: string,
  points: TimeflowPoint[],
): void {
  const series: TimeflowSeries = { slug, qid, unit, quantityLabel, points }
  SERIES_BY_SLUG[slug] = series
  if (qid) SERIES_BY_QID[qid.toUpperCase()] = series
}

for (const [slug, points] of Object.entries(EMPIRE_POPULATION_SERIES)) {
  const qid =
    slug === 'roman'
      ? 'Q2277'
      : slug === 'han'
        ? 'Q13401'
        : slug === 'mongol'
          ? 'Q12597'
          : slug === 'british'
            ? 'Q8686'
            : slug === 'ottoman'
              ? 'Q12560'
              : slug === 'qing'
                ? 'Q8733'
                : slug === 'byzantine'
                  ? 'Q12544'
                  : slug === 'holy-roman'
                    ? 'Q12548'
                    : undefined
  registerSeries(slug, qid, 'population_millions', 'Population (millions)', points)
}

for (const [slug, points] of Object.entries(ACTIVITY_SERIES)) {
  const qid =
    slug === 'impressionism'
      ? 'Q40415'
      : slug === 'post-impression'
        ? 'Q40416'
        : slug === 'punk'
          ? 'Q3071'
          : slug === 'romantic-music'
            ? 'Q37068'
            : slug === 'classical-music'
              ? 'Q8362'
              : slug === 'baroque'
                ? 'Q37853'
                : slug === 'baroque-music'
                  ? 'Q8361'
                  : slug === 'jazz'
                    ? 'Q188539'
                    : slug === 'renaissance'
                      ? 'Q4692'
                      : slug === 'romantic'
                        ? 'Q37068'
                        : undefined
  registerSeries(slug, qid, 'activity_count', 'Notable activity (indexed)', points)
}

function sortedPoints(series: TimeflowSeries): TimeflowPoint[] {
  return [...series.points].sort((a, b) => a.year - b.year)
}

export function timeflowSeriesForNode(node: TimelineNode): TimeflowSeries | null {
  if (node.metadata?.isDetail === true) return null
  const slug = segmentDetailSlug(node) ?? (node.id.startsWith('demo-') ? node.id.slice(5) : null)
  if (slug && SERIES_BY_SLUG[slug]) return SERIES_BY_SLUG[slug]
  const qid = node.wikidata_id?.match(/^(Q\d+)/i)?.[1]?.toUpperCase()
  if (qid && SERIES_BY_QID[qid]) return SERIES_BY_QID[qid]
  return null
}

export function interpolateFlowValue(series: TimeflowSeries, year: number): number {
  const points = sortedPoints(series)
  if (points.length === 0) return 0
  if (year <= points[0].year) return points[0].value
  if (year >= points[points.length - 1].year) return points[points.length - 1].value
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]
    const b = points[i + 1]
    if (year >= a.year && year <= b.year) {
      const t = (year - a.year) / Math.max(b.year - a.year, 1e-9)
      return a.value + t * (b.value - a.value)
    }
  }
  return points[points.length - 1].value
}

function bucketStepYears(viewport: ViewportBounds, node: TimelineNode, width: number): number {
  const span = Math.min(viewport.timeMax, node.time_end) - Math.max(viewport.timeMin, node.time_start)
  if (span <= 0) return 1
  const pxPerYear = width / Math.max(span, 1e-9)
  const targetPx = 6
  const yearsPerBucket = targetPx / Math.max(pxPerYear, 1e-9)
  if (yearsPerBucket <= 2) return 1
  if (yearsPerBucket <= 10) return 5
  if (yearsPerBucket <= 25) return 10
  if (yearsPerBucket <= 60) return 25
  if (yearsPerBucket <= 150) return 50
  if (yearsPerBucket <= 400) return 100
  return 250
}

export function sampleFlowBuckets(
  node: TimelineNode,
  series: TimeflowSeries,
  viewport: ViewportBounds,
  width: number,
  _scaleMode: TimeScaleMode,
): FlowBucket[] {
  const start = Math.max(viewport.timeMin, node.time_start)
  const end = Math.min(viewport.timeMax, node.time_end)
  if (end <= start) return []

  const step = bucketStepYears(viewport, node, width)
  const buckets: FlowBucket[] = []
  let cursor = start
  while (cursor < end) {
    const bucketEnd = Math.min(end, cursor + step)
    const mid = (cursor + bucketEnd) / 2
    buckets.push({
      start: cursor,
      end: bucketEnd,
      value: interpolateFlowValue(series, mid),
    })
    cursor = bucketEnd
  }
  return buckets
}

export function valueToHeightPx(value: number, series: TimeflowSeries): number {
  const minPx = series.minPx ?? DEFAULT_MIN_PX
  const maxPx = series.maxPx ?? DEFAULT_MAX_PX
  const points = sortedPoints(series)
  const minVal = Math.min(...points.map((p) => p.value))
  const maxVal = Math.max(...points.map((p) => p.value), minVal + 1e-9)

  if (series.unit === 'population_millions') {
    const logMin = Math.log(Math.max(minVal, 0.1))
    const logMax = Math.log(maxVal)
    const logVal = Math.log(Math.max(value, 0.1))
    const ratio = (logVal - logMin) / Math.max(logMax - logMin, 1e-9)
    return Math.round(minPx + ratio * (maxPx - minPx))
  }

  const ratio = (value - minVal) / Math.max(maxVal - minVal, 1e-9)
  return Math.round(minPx + ratio * (maxPx - minPx))
}

export function peakFlowThicknessPx(node: TimelineNode): number | null {
  const series = timeflowSeriesForNode(node)
  if (!series) return null
  let peak = series.minPx ?? DEFAULT_MIN_PX
  for (const point of series.points) {
    if (point.year < node.time_start || point.year > node.time_end) continue
    peak = Math.max(peak, valueToHeightPx(point.value, series))
  }
  const startVal = interpolateFlowValue(series, node.time_start)
  const endVal = interpolateFlowValue(series, node.time_end)
  peak = Math.max(peak, valueToHeightPx(startVal, series), valueToHeightPx(endVal, series))
  return peak
}

export function flowThicknessAtYear(node: TimelineNode, year: number): number | null {
  const series = timeflowSeriesForNode(node)
  if (!series) return null
  if (year < node.time_start || year > node.time_end) return null
  return valueToHeightPx(interpolateFlowValue(series, year), series)
}

export function flowThicknessAtX(
  node: TimelineNode,
  x: number,
  rowY: number,
  rowMaxHeight: number,
  viewport: ViewportBounds,
  width: number,
  scaleMode: TimeScaleMode,
): { y0: number; y1: number; height: number } | null {
  const series = timeflowSeriesForNode(node)
  if (!series) return null
  const year = xToYear(x, viewport, width, scaleMode)
  const height = flowThicknessAtYear(node, year)
  if (height == null) return null
  const center = rowY + rowMaxHeight / 2
  return { y0: center - height / 2, y1: center + height / 2, height }
}

export interface FlowProfilePoint {
  x: number
  h: number
}

/** Dense screen-space samples for a unified variable-thickness ribbon. */
export function sampleFlowProfilePoints(
  node: TimelineNode,
  series: TimeflowSeries,
  viewport: ViewportBounds,
  width: number,
  scaleMode: TimeScaleMode,
  barLeft: number,
  barRight: number,
): FlowProfilePoint[] {
  const spanPx = barRight - barLeft
  if (spanPx < 1) return []

  const stepPx = Math.max(2, Math.min(6, spanPx / 96))
  const points: FlowProfilePoint[] = []

  for (let x = barLeft; x < barRight; x += stepPx) {
    const year = xToYear(x, viewport, width, scaleMode)
    const clampedYear = Math.max(node.time_start, Math.min(node.time_end, year))
    points.push({
      x,
      h: valueToHeightPx(interpolateFlowValue(series, clampedYear), series),
    })
  }

  const tailYear = xToYear(barRight, viewport, width, scaleMode)
  const clampedTail = Math.max(node.time_start, Math.min(node.time_end, tailYear))
  const tail = {
    x: barRight,
    h: valueToHeightPx(interpolateFlowValue(series, clampedTail), series),
  }
  const last = points[points.length - 1]
  if (!last || Math.abs(last.x - tail.x) > 0.25) points.push(tail)
  else last.x = tail.x

  return points
}
