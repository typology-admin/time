import type { ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import {
  canvasPalette,
  getCanvasTheme,
  tierBandFill,
  type CanvasTheme,
} from '../../state/lod/tierColors'
import {
  computeTimeTicks,
  formatTickYear,
  yearToX,
} from '../../state/timeAxis'
import { drawTimeSegment, NARROW_BAR_MAX_PX } from './drawSegments'
import {
  AXIS_HEIGHT,
  type TierBandLayout,
  type TimelineLayout,
} from './tierLayout'

export { AXIS_HEIGHT } from './tierLayout'

export interface DrawContext {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  dpr: number
  viewport: ViewportBounds
  scaleMode: TimeScaleMode
  plotHeight: number
  theme?: CanvasTheme
}

function drawTierBandBackgrounds(
  ctx: CanvasRenderingContext2D,
  bands: TierBandLayout[],
  width: number,
  plotHeight: number,
  theme: CanvasTheme,
): void {
  for (const band of bands) {
    const { yTop, height, tier } = band
    ctx.fillStyle = tierBandFill(tier, theme)
    ctx.fillRect(0, yTop, width, height)
  }

  if (bands.length > 0 && plotHeight > 0) {
    const last = bands[bands.length - 1]
    const lastBottom = last.yTop + last.height
    if (plotHeight > lastBottom) {
      ctx.fillStyle = tierBandFill(last.tier, theme)
      ctx.fillRect(0, lastBottom, width, plotHeight - lastBottom)
    }
  }
}

export function drawTimelineGrid({
  ctx,
  width,
  height,
  viewport,
  scaleMode,
  plotHeight,
  theme = getCanvasTheme(),
}: DrawContext): void {
  const palette = canvasPalette(theme)
  const axisY = plotHeight
  const ticks = computeTimeTicks(viewport, scaleMode)

  const gridBottom = Math.max(axisY, height - AXIS_HEIGHT)
  for (const year of ticks) {
    const x = yearToX(year, viewport, width, scaleMode)
    ctx.strokeStyle = palette.gridMinor
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x + 0.5, 0)
    ctx.lineTo(x + 0.5, gridBottom)
    ctx.stroke()
  }

  ctx.strokeStyle = palette.gridAxis
  ctx.beginPath()
  ctx.moveTo(0, axisY + 0.5)
  ctx.lineTo(width, axisY + 0.5)
  ctx.stroke()

  ctx.fillStyle = palette.tick
  const fontFamily =
    typeof document !== 'undefined'
      ? getComputedStyle(document.documentElement).fontFamily
      : '-apple-system, system-ui, sans-serif'
  ctx.font = `500 10px ${fontFamily}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  for (const year of ticks) {
    const x = yearToX(year, viewport, width, scaleMode)
    if (x < 4 || x > width - 4) continue
    ctx.fillText(formatTickYear(year), x, axisY + 6)
  }
  ctx.textAlign = 'left'

  if (height > axisY + AXIS_HEIGHT) {
    ctx.fillStyle = theme === 'dark' ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.03)'
    ctx.fillRect(0, axisY + AXIS_HEIGHT, width, height - axisY - AXIS_HEIGHT)
  }
}

export function drawTimelineNodes(
  { ctx, width, viewport, scaleMode, theme = getCanvasTheme() }: DrawContext,
  layout: TimelineLayout,
): void {
  const { bands, rows } = layout
  if (bands.length === 0) return

  drawTierBandBackgrounds(ctx, bands, width, layout.plotHeight, theme)

  for (const row of rows) {
    const { node, y, barHeight, isDetail, isSelected, isExpandedParent } = row
    const x0 = yearToX(node.time_start, viewport, width, scaleMode)
    const x1 = yearToX(node.time_end, viewport, width, scaleMode)
    const category = String(node.metadata?.category ?? node.entity_type)

    const barW = Math.max(x1 - x0, barHeight)
    drawTimeSegment(
      ctx,
      x0,
      x1,
      y,
      barHeight,
      node.lod_tier,
      category,
      viewport,
      scaleMode,
      width,
      theme,
      {
        drawExternalStub: barW < NARROW_BAR_MAX_PX,
        highlighted: isSelected || isExpandedParent,
        isDetail,
      },
    )
  }
}
