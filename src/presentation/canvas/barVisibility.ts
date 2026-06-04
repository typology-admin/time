import type { ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import { yearToX } from '../../state/timeAxis'

export interface VisibleBarSpan {
  x0: number
  x1: number
  barW: number
  visLeft: number
  visRight: number
  visibleWidth: number
  barRight: number
}

/**
 * Pixel geometry for a segment intersecting the plot.
 * Returns null when the bar is off-screen or too little is visible to label.
 */
export function visibleBarSpan(
  timeStart: number,
  timeEnd: number,
  viewport: ViewportBounds,
  plotWidth: number,
  scaleMode: TimeScaleMode,
  tierLabelWidth: number,
  minVisiblePx = 4,
  /** Match canvas bar width (e.g. row.barHeight for point events). */
  minBarPx = 1,
): VisibleBarSpan | null {
  if (plotWidth <= 0) return null

  const x0 = yearToX(timeStart, viewport, plotWidth, scaleMode)
  const x1 = yearToX(timeEnd, viewport, plotWidth, scaleMode)
  const barW = Math.max(x1 - x0, minBarPx)
  const barRight = x0 + barW

  if (barRight < tierLabelWidth + 2 || x0 > plotWidth - 4) return null

  const visLeft = Math.max(x0, tierLabelWidth)
  const visRight = Math.min(barRight, plotWidth - 8)
  const visibleWidth = visRight - visLeft
  if (visibleWidth < minVisiblePx) return null

  return { x0, x1, barW, visLeft, visRight, visibleWidth, barRight }
}
