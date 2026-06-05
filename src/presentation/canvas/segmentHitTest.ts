import type { TimelineNode, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import { yearToX } from '../../state/timeAxis'
import type { LaidOutNode, TimelineLayout } from './tierLayout'

/** Allow clicks slightly above/below a 16px lane in a packed human row. */
const LANE_HIT_SLOP_PX = 6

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
): TimelineNode | null {
  let best: { row: LaidOutNode; area: number; yMiss: number } | null = null

  for (const row of layout.rows) {
    const geom = barGeometry(row, viewport, width, scaleMode, tierLabelWidth)
    if (!geom) continue
    if (x < geom.left || x > geom.right) continue

    const y0 = row.y
    const y1 = row.y + row.barHeight
    const yMiss = y < y0 ? y0 - y : y > y1 ? y - y1 : 0
    if (yMiss > LANE_HIT_SLOP_PX) continue

    if (
      !best ||
      yMiss < best.yMiss - 0.01 ||
      (Math.abs(yMiss - best.yMiss) < 0.01 && row.y < best.row.y - 0.01) ||
      (Math.abs(yMiss - best.yMiss) < 0.01 &&
        Math.abs(row.y - best.row.y) < 0.01 &&
        geom.area < best.area)
    ) {
      best = { row, area: geom.area, yMiss }
    }
  }

  return best?.row.node ?? null
}
