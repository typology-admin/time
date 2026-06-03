import type { TimelineNode, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import { yearToX } from '../../state/timeAxis'
import type { TimelineLayout } from './tierLayout'

export function hitTestSegment(
  x: number,
  y: number,
  layout: TimelineLayout,
  viewport: ViewportBounds,
  scaleMode: TimeScaleMode,
  width: number,
): TimelineNode | null {
  for (let i = layout.rows.length - 1; i >= 0; i--) {
    const row = layout.rows[i]
    const x0 = yearToX(row.node.time_start, viewport, width, scaleMode)
    const x1 = yearToX(row.node.time_end, viewport, width, scaleMode)
    const barW = Math.max(x1 - x0, row.barHeight)
    if (x >= x0 && x <= x0 + barW && y >= row.y && y <= row.y + row.barHeight) {
      return row.node
    }
  }
  return null
}
