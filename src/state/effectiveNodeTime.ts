import type { TimelineNode, ViewportBounds } from '../data/types/timeline'
import { isDateSafeYear } from './formatYear'
import { presentCalendarYear, presentFractionalYear } from './presentTime'

function isIntegerYear(value: number): boolean {
  return Math.abs(value - Math.round(value)) < 1e-6
}

/**
 * Catalog rows use integer end years (e.g. 2026) to mean “still ongoing”.
 * On sub-year zoom that reads as Jan 1 — extend to the real present.
 */
export function effectiveTimeEnd(
  timeEnd: number,
  entityType?: string,
): number {
  const now = presentFractionalYear()
  const calendarYear = presentCalendarYear()

  if (!isIntegerYear(timeEnd)) {
    return timeEnd
  }

  if (timeEnd >= calendarYear) {
    return Math.max(timeEnd, now)
  }

  // Living people: seed often uses the build-year as open end.
  if (entityType === 'person' && timeEnd >= calendarYear - 1) {
    return Math.max(timeEnd, now)
  }

  return timeEnd
}

export function applyEffectiveNodeTimes(nodes: TimelineNode[]): TimelineNode[] {
  let changed = false
  const mapped = nodes.map((node) => {
    const end = effectiveTimeEnd(node.time_end, node.entity_type)
    if (end === node.time_end) return node
    changed = true
    return { ...node, time_end: end }
  })
  return changed ? mapped : nodes
}

/** Whether a segment intersects the visible window (uses ongoing-year extension). */
export function nodeOverlapsViewport(node: TimelineNode, viewport: ViewportBounds): boolean {
  const end = effectiveTimeEnd(node.time_end, node.entity_type)
  return end >= viewport.timeMin && node.time_start <= viewport.timeMax
}

/**
 * Widen fetch bounds so integer catalog end-years (Jan 1) and open person rows
 * still match when the viewport is centered on “now” mid-year.
 */
export function expandViewportForFetch(viewport: ViewportBounds): ViewportBounds {
  const now = presentFractionalYear()
  const calYear = presentCalendarYear()
  let timeMin = viewport.timeMin
  const timeMax = Math.max(viewport.timeMax, now)
  const viewingPresentYear = timeMax >= calYear && timeMin < calYear + 1

  if (viewingPresentYear) {
    timeMin = Math.min(timeMin, calYear - 1)
  }

  return { timeMin, timeMax }
}

export function viewportContextYear(viewport: { timeMin: number; timeMax: number }): number {
  const center = (viewport.timeMin + viewport.timeMax) / 2
  if (!Number.isFinite(center)) return 0
  const y = Math.trunc(center)
  // Deep time: JS Date cannot represent years beyond ~±271k — return the astronomical year.
  if (!isDateSafeYear(y)) return y
  const frac = center - y
  const daysInYear = 365 + (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 1 : 0)
  const dayIndex = Math.min(daysInYear - 1, Math.max(0, Math.round(frac * daysInYear)))
  const date = new Date(Date.UTC(y, 0, 1 + dayIndex))
  const full = date.getUTCFullYear()
  return Number.isFinite(full) ? full : y
}
