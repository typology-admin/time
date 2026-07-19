import type { TimelineNode, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import { flowThicknessAtX } from '../../data/timeflowSeries'
import { yearToX } from '../../state/timeAxis'
import type { LaidOutNode, TimelineLayout } from './tierLayout'

/** Allow clicks slightly above/below a 16px lane in a packed human row. */
const LANE_HIT_SLOP_PX = 6

function detailParentId(row: LaidOutNode): string | null {
  const parent = row.node.metadata?.parentId
  return typeof parent === 'string' ? parent : null
}

function pickBest(candidates: { row: LaidOutNode; area: number; yMiss: number }[]) {
  return candidates.reduce((best, cur) => {
    if (
      !best ||
      cur.yMiss < best.yMiss - 0.01 ||
      (Math.abs(cur.yMiss - best.yMiss) < 0.01 && cur.row.y < best.row.y - 0.01) ||
      (Math.abs(cur.yMiss - best.yMiss) < 0.01 &&
        Math.abs(cur.row.y - best.row.y) < 0.01 &&
        cur.area < best.area)
    ) {
      return cur
    }
    return best
  })
}

function barGeometry(
  row: LaidOutNode,
  viewport: ViewportBounds,
  width: number,
  scaleMode: TimeScaleMode,
  tierLabelWidth: number,
): { left: number; right: number; area: number } | null {
  const x0 = yearToX(row.node.time_start, viewport, width, scaleMode)
  const x1 = yearToX(row.node.time_end, viewport, width, scaleMode)
  const barW = Math.max(x1 - x0, row.barHeight)
  const left = Math.max(x0, tierLabelWidth)
  const right = x0 + barW
  if (right <= left) return null
  return { left, right, area: barW * row.barHeight }
}

/**
 * Pick the topmost matching row (smallest y), then the smallest bar area —
 * avoids long lifespan bars (e.g. Dieter Rams) stealing clicks from stacked lanes.
 */
export function hitTestSegment(
  x: number,
  y: number,
  layout: TimelineLayout,
  viewport: ViewportBounds,
  scaleMode: TimeScaleMode,
  width: number,
  tierLabelWidth = 0,
  expandedNodeId: string | null = null,
): TimelineNode | null {
  const candidates: { row: LaidOutNode; area: number; yMiss: number }[] = []

  for (const row of layout.rows) {
    const geom = barGeometry(row, viewport, width, scaleMode, tierLabelWidth)
    if (!geom) continue
    if (x < geom.left || x > geom.right) continue

    const flowBand = flowThicknessAtX(
      row.node,
      x,
      row.y,
      row.barHeight,
      viewport,
      width,
      scaleMode,
    )
    const y0 = flowBand?.y0 ?? row.y
    const y1 = flowBand?.y1 ?? row.y + row.barHeight
    const yMiss = y < y0 ? y0 - y : y > y1 ? y - y1 : 0
    if (yMiss > LANE_HIT_SLOP_PX) continue

    candidates.push({ row, area: geom.area, yMiss })
  }

  if (!candidates.length) return null

  if (expandedNodeId) {
    const detailCandidates = candidates.filter(
      (c) => c.row.isDetail === true && detailParentId(c.row) === expandedNodeId,
    )
    if (detailCandidates.length) {
      const bestDetail = pickBest(detailCandidates)!
      const parentHit = candidates.find((c) => c.row.node.id === expandedNodeId)
      // While expanded, prefer sub-segment rows whenever they are at least as close vertically.
      if (!parentHit || bestDetail.yMiss <= parentHit.yMiss) {
        return bestDetail.row.node
      }
    }
  }

  const foreground = candidates.filter((c) => !c.row.isUnderlay)
  return pickBest(foreground.length ? foreground : candidates)!.row.node
}
