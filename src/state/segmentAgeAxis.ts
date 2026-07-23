import { formatYearPlain } from './formatYear'
import type { TimelineNode, ViewportBounds } from '../data/types/timeline'
import type { LaidOutNode } from '../presentation/canvas/tierLayout'
import { computeTimeTicks, yearToX } from './timeAxis'

export const SEGMENT_AXIS_HEIGHT = 16
export const SEGMENT_AXIS_GAP = 4
/** Minimum center-to-center spacing between expanded-segment axis labels. */
export const SEGMENT_AXIS_MIN_LABEL_SPACING_PX = 34

export function isPersonNode(node: TimelineNode): boolean {
  return node.entity_type === 'person'
}

/** Label for ticks along an expanded segment (age for people, calendar year otherwise). */
export function formatSegmentAxisLabel(year: number, node: TimelineNode): string {
  const y = Math.round(year)
  if (isPersonNode(node)) {
    const birth = Math.round(node.time_start)
    const age = y - birth
    return age === 0 ? '0' : String(age)
  }
  return formatYearPlain(y)
}

export function segmentAxisTitle(node: TimelineNode): string {
  return isPersonNode(node) ? 'Age' : 'Years'
}

export function segmentViewport(node: TimelineNode): ViewportBounds {
  const pad = Math.max((node.time_end - node.time_start) * 0.06, 0.5)
  return {
    timeMin: node.time_start - pad,
    timeMax: node.time_end + pad,
  }
}

export function segmentAxisTicks(node: TimelineNode, maxTicks = 8): number[] {
  const vp = segmentViewport(node)
  return computeTimeTicks(vp, 'linear', maxTicks)
}

/** Axis tick years thinned to fit the on-screen segment bar width. */
export function computeSegmentAxisTicks(
  node: TimelineNode,
  viewport: ViewportBounds,
  plotWidth: number,
  scaleMode: 'linear' | 'log',
  barWidthPx: number,
  titleReservePx: number,
  minSpacingPx = SEGMENT_AXIS_MIN_LABEL_SPACING_PX,
): number[] {
  if (barWidthPx <= titleReservePx + minSpacingPx || plotWidth <= 0) return []

  const usablePx = Math.max(barWidthPx - titleReservePx - 8, minSpacingPx)
  const maxTicks = Math.max(2, Math.floor(usablePx / minSpacingPx))
  const candidates = segmentAxisTicks(node, maxTicks)

  const { x0, x1 } = segmentAxisXBounds(node, viewport, plotWidth, scaleMode)
  const barLeft = Math.min(x0, x1)
  const barRight = Math.max(x0, x1)
  const innerLeft = barLeft + titleReservePx
  const innerRight = barRight - 8

  const kept: number[] = []
  let lastX = -Infinity
  for (const year of candidates) {
    const tx = yearToX(year, viewport, plotWidth, scaleMode)
    if (tx < innerLeft || tx > innerRight) continue
    if (kept.length === 0 || tx - lastX >= minSpacingPx) {
      kept.push(year)
      lastX = tx
    }
  }
  return kept
}

export interface ExpandedGroupBounds {
  parent: LaidOutNode
  yTop: number
  /** Bottom of detail sub-rows (before age axis). */
  detailsBottom: number
  /** Bottom including age axis strip. */
  yBottom: number
  x0: number
  x1: number
}

export function expandedGroupBounds(
  rows: LaidOutNode[],
  expandedNodeId: string | null,
  viewport: ViewportBounds,
  plotWidth: number,
  scaleMode: 'linear' | 'log',
  /** Extra px under detail lanes (highlight “more” / label stacks) without moving stubs. */
  revealExtraPx = 0,
): ExpandedGroupBounds | null {
  const group = expandedGroupBottom(rows, expandedNodeId)
  if (!group) return null
  const { x0, x1 } = segmentAxisXBounds(group.parent.node, viewport, plotWidth, scaleMode)
  const detailsBottom = group.bottom + Math.max(0, revealExtraPx)
  return {
    parent: group.parent,
    yTop: group.parent.y,
    detailsBottom,
    yBottom: detailsBottom + SEGMENT_AXIS_GAP + SEGMENT_AXIS_HEIGHT,
    x0: Math.min(x0, x1),
    x1: Math.max(x0, x1),
  }
}

export function expandedGroupBottom(
  rows: LaidOutNode[],
  expandedNodeId: string | null,
): { parent: LaidOutNode; bottom: number } | null {
  const parent = rows.find((r) => r.node.id === expandedNodeId)
  if (!parent) return null
  let bottom = parent.y + parent.barHeight
  for (const row of rows) {
    if (row.isDetail && row.y >= parent.y - 1 && row.tier === parent.tier) {
      bottom = Math.max(bottom, row.y + row.barHeight)
    }
  }
  return { parent, bottom }
}

export function expandedNodeIdSet(rows: LaidOutNode[], expandedNodeId: string | null): Set<string> {
  const ids = new Set<string>()
  if (!expandedNodeId) return ids
  const parent = rows.find((r) => r.node.id === expandedNodeId)
  if (!parent) return ids
  ids.add(parent.node.id)
  for (const row of rows) {
    if (row.isDetail && row.tier === parent.tier && row.y >= parent.y - 1) {
      ids.add(row.node.id)
    }
  }
  return ids
}

/** Push rows below the expanded group so reveal padding fits under detail lanes. */
export function shiftRowsForHighlightReveal(
  rows: LaidOutNode[],
  expandedNodeId: string | null,
  extraPx: number,
): void {
  if (!expandedNodeId || extraPx <= 0) return
  const group = expandedGroupBottom(rows, expandedNodeId)
  if (!group) return
  const keep = expandedNodeIdSet(rows, expandedNodeId)
  const threshold = group.bottom - 0.5
  for (const row of rows) {
    if (!keep.has(row.node.id) && row.y >= threshold) {
      row.y += extraPx
    }
  }
}

/** Push non-expanded rows down so the segment age axis does not overlap them. */
export function shiftRowsForSegmentAxis(rows: LaidOutNode[], expandedNodeId: string | null): void {
  const group = expandedGroupBottom(rows, expandedNodeId)
  if (!group) return
  const keep = expandedNodeIdSet(rows, expandedNodeId)
  const shift = SEGMENT_AXIS_GAP + SEGMENT_AXIS_HEIGHT
  const threshold = group.bottom - 0.5
  for (const row of rows) {
    if (!keep.has(row.node.id) && row.y >= threshold) {
      row.y += shift
    }
  }
}

export function segmentAxisXBounds(
  node: TimelineNode,
  globalViewport: ViewportBounds,
  width: number,
  scaleMode: 'linear' | 'log',
): { x0: number; x1: number } {
  const x0 = yearToX(node.time_start, globalViewport, width, scaleMode)
  const x1 = yearToX(node.time_end, globalViewport, width, scaleMode)
  return { x0: Math.min(x0, x1), x1: Math.max(x0, x1) }
}
