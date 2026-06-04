import type { PersonalSegment } from '../../data/types/personalSegment'
import type { TimeWindow } from '../../data/types/timeWindow'
import type { ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import {
  expandedGroupBottom,
  formatSegmentAxisLabel,
  SEGMENT_AXIS_GAP,
  SEGMENT_AXIS_HEIGHT,
  segmentAxisTicks,
  segmentAxisTitle,
} from '../../state/segmentAgeAxis'
import {
  canvasPalette,
  getCanvasTheme,
  tierBandFill,
  type CanvasTheme,
} from '../../state/lod/tierColors'
import { PRESENT_YEAR } from '../../state/lod/zoomToLod'
import {
  computeAxisTicks,
  computeTimeTicks,
  formatAxisTickYear,
  yearToX,
} from '../../state/timeAxis'

const YEAR_ZERO = 0

const REFERENCE_MARKERS: Array<{ year: number; label: string; lineKey: 'gridOrigin' | 'gridNow' }> =
  [
    { year: YEAR_ZERO, label: '0', lineKey: 'gridOrigin' },
    { year: PRESENT_YEAR, label: 'Now', lineKey: 'gridNow' },
  ]

function drawReferenceMarkerLine(
  ctx: CanvasRenderingContext2D,
  x: number,
  gridBottom: number,
  strokeStyle: string,
): void {
  ctx.save()
  ctx.strokeStyle = strokeStyle
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(x + 0.5, 0)
  ctx.lineTo(x + 0.5, gridBottom)
  ctx.stroke()
  ctx.restore()
}
import { drawTimeSegment, NARROW_BAR_MAX_PX } from './drawSegments'
import { type TierBandLayout, type TimelineLayout } from './tierLayout'

export { AXIS_HEIGHT } from './tierLayout'

export interface DrawContext {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  dpr: number
  viewport: ViewportBounds
  scaleMode: TimeScaleMode
  plotHeight: number
  /** When set, vertical grid lines extend to at least this height (e.g. full viewport). */
  gridHeight?: number
  theme?: CanvasTheme
}

function drawTierBandBackgrounds(
  ctx: CanvasRenderingContext2D,
  bands: TierBandLayout[],
  width: number,
  plotHeight: number,
  canvasHeight: number,
  theme: CanvasTheme,
): void {
  for (const band of bands) {
    const { yTop, height: bandHeight, tier } = band
    ctx.fillStyle = tierBandFill(tier, theme)
    ctx.fillRect(0, yTop, width, bandHeight)
  }

  const fillBottom = Math.max(plotHeight, canvasHeight)
  if (bands.length > 0 && fillBottom > 0) {
    const last = bands[bands.length - 1]
    const lastBottom = last.yTop + last.height
    if (fillBottom > lastBottom) {
      ctx.fillStyle = tierBandFill(last.tier, theme)
      ctx.fillRect(0, lastBottom, width, fillBottom - lastBottom)
    }
  }
}

export function drawPersonalSegmentHighlight(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  viewport: ViewportBounds,
  scaleMode: TimeScaleMode,
  segment: PersonalSegment | null,
  theme: CanvasTheme = getCanvasTheme(),
): void {
  if (!segment || segment.enabled === false) return
  const x0 = yearToX(segment.birthYear, viewport, width, scaleMode)
  const x1 = yearToX(segment.endYear, viewport, width, scaleMode)
  const left = Math.min(x0, x1)
  const right = Math.max(x0, x1)
  if (right < 0 || left > width) return

  const bandLeft = Math.max(0, left)
  const bandRight = Math.min(width, right)
  const bandW = bandRight - bandLeft
  if (bandW < 1) return

  const dim = theme === 'dark' ? 'rgba(0, 0, 0, 0.35)' : 'rgba(0, 0, 0, 0.08)'
  const tint =
    theme === 'dark' ? 'hsla(38, 85%, 58%, 0.14)' : 'hsla(38, 92%, 48%, 0.16)'
  const fadePx = Math.min(20, Math.max(8, bandW * 0.08))

  ctx.save()

  ctx.fillStyle = tint
  ctx.fillRect(bandLeft, 0, bandW, height)

  if (bandLeft > fadePx) {
    ctx.fillStyle = dim
    ctx.fillRect(0, 0, bandLeft - fadePx, height)
  }

  if (bandLeft > 0) {
    const fadeLeft = Math.max(0, bandLeft - fadePx)
    const g = ctx.createLinearGradient(fadeLeft, 0, bandLeft, 0)
    g.addColorStop(0, dim)
    g.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = g
    ctx.fillRect(fadeLeft, 0, bandLeft - fadeLeft, height)
  }

  if (bandRight + fadePx < width) {
    ctx.fillStyle = dim
    ctx.fillRect(bandRight + fadePx, 0, width - bandRight - fadePx, height)
  }

  if (bandRight < width) {
    const g = ctx.createLinearGradient(bandRight, 0, bandRight + fadePx, 0)
    g.addColorStop(0, 'rgba(0, 0, 0, 0)')
    g.addColorStop(1, dim)
    ctx.fillStyle = g
    ctx.fillRect(bandRight, 0, Math.min(fadePx, width - bandRight), height)
  }

  const label = (segment.label ?? 'My life').trim()
  if (label && bandW > 48) {
    const fontFamily =
      typeof document !== 'undefined'
        ? getComputedStyle(document.documentElement).fontFamily
        : 'system-ui, sans-serif'
    ctx.font = `600 11px ${fontFamily}`
    ctx.fillStyle = theme === 'dark' ? 'hsla(38, 75%, 78%, 0.92)' : 'hsla(32, 70%, 32%, 0.9)'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillText(label, bandLeft + bandW / 2, 10)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
  }
  ctx.restore()
}

export function drawTimeWindowHighlight(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  viewport: ViewportBounds,
  scaleMode: TimeScaleMode,
  timeWindow: TimeWindow | null,
  theme: CanvasTheme = getCanvasTheme(),
): void {
  if (!timeWindow) return
  const x0 = yearToX(timeWindow.timeMin, viewport, width, scaleMode)
  const x1 = yearToX(timeWindow.timeMax, viewport, width, scaleMode)
  const left = Math.min(x0, x1)
  const right = Math.max(x0, x1)
  const dim = theme === 'dark' ? 'rgba(0, 0, 0, 0.35)' : 'rgba(0, 0, 0, 0.08)'

  ctx.save()
  if (left > 0) {
    ctx.fillStyle = dim
    ctx.fillRect(0, 0, left, height)
  }
  if (right < width) {
    ctx.fillStyle = dim
    ctx.fillRect(right, 0, width - right, height)
  }
  ctx.strokeStyle = theme === 'dark' ? 'rgba(250, 250, 250, 0.45)' : 'rgba(9, 9, 11, 0.35)'
  ctx.lineWidth = 2
  ctx.setLineDash([6, 4])
  ctx.strokeRect(left + 0.5, 0.5, right - left - 1, height - 1)
  ctx.setLineDash([])
  ctx.restore()
}

function drawExpandedSegmentAxis(
  ctx: CanvasRenderingContext2D,
  layout: TimelineLayout,
  viewport: ViewportBounds,
  scaleMode: TimeScaleMode,
  width: number,
  expandedNodeId: string | null,
  theme: CanvasTheme,
): void {
  const group = expandedGroupBottom(layout.rows, expandedNodeId)
  if (!group) return

  const { parent, bottom } = group
  const axisTop = bottom + SEGMENT_AXIS_GAP
  const axisH = SEGMENT_AXIS_HEIGHT
  const x0 = yearToX(parent.node.time_start, viewport, width, scaleMode)
  const x1 = yearToX(parent.node.time_end, viewport, width, scaleMode)
  const left = Math.min(x0, x1)
  const right = Math.max(x0, x1)
  const barW = Math.max(right - left, 24)
  const palette = canvasPalette(theme)
  const fontFamily =
    typeof document !== 'undefined'
      ? getComputedStyle(document.documentElement).fontFamily
      : '-apple-system, system-ui, sans-serif'

  ctx.save()
  ctx.fillStyle = theme === 'dark' ? 'rgba(24, 24, 27, 0.92)' : 'rgba(250, 250, 250, 0.95)'
  ctx.beginPath()
  ctx.roundRect(left, axisTop, barW, axisH, 4)
  ctx.fill()
  ctx.strokeStyle = palette.gridAxis
  ctx.lineWidth = 1
  ctx.stroke()

  const ticks = segmentAxisTicks(parent.node)
  ctx.fillStyle = palette.tick
  ctx.font = `500 9px ${fontFamily}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  for (const year of ticks) {
    const tx = yearToX(year, viewport, width, scaleMode)
    if (tx < left + 12 || tx > left + barW - 12) continue
    ctx.fillText(formatSegmentAxisLabel(year, parent.node), tx, axisTop + axisH / 2)
  }

  ctx.textAlign = 'left'
  ctx.font = `600 8px ${fontFamily}`
  ctx.fillStyle = palette.tick
  ctx.fillText(segmentAxisTitle(parent.node), left + 4, axisTop + axisH / 2)
  ctx.restore()
}

export function drawTimelineGrid({
  ctx,
  width,
  height,
  viewport,
  scaleMode,
  plotHeight,
  gridHeight,
  theme = getCanvasTheme(),
}: DrawContext): void {
  const palette = canvasPalette(theme)
  const ticks = computeTimeTicks(viewport, scaleMode)
  /** Vertical grid lines span the full painted canvas (at least viewport height). */
  const gridBottom = gridHeight ?? Math.max(height, plotHeight)

  for (const year of ticks) {
    const x = yearToX(year, viewport, width, scaleMode)
    ctx.strokeStyle = palette.gridMinor
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x + 0.5, 0)
    ctx.lineTo(x + 0.5, gridBottom)
    ctx.stroke()
  }

  const { timeMin, timeMax } = viewport
  for (const marker of REFERENCE_MARKERS) {
    if (marker.year < timeMin || marker.year > timeMax) continue
    const x = yearToX(marker.year, viewport, width, scaleMode)
    if (x < -2 || x > width + 2) continue
    drawReferenceMarkerLine(ctx, x, gridBottom, palette[marker.lineKey])
  }
}

export interface DrawAxisContext {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  viewport: ViewportBounds
  scaleMode: TimeScaleMode
  theme?: CanvasTheme
}

/** Year scale pinned to the bottom of the viewport (separate from scrollable plot). */
export function drawTimelineAxis({
  ctx,
  width,
  height,
  viewport,
  scaleMode,
  theme = getCanvasTheme(),
}: DrawAxisContext): void {
  const palette = canvasPalette(theme)
  const minSpacing = width < 480 ? 64 : width < 768 ? 56 : 48
  const ticks = computeAxisTicks(viewport, scaleMode, width, minSpacing)
  const fontFamily =
    typeof document !== 'undefined'
      ? getComputedStyle(document.documentElement).fontFamily
      : '-apple-system, system-ui, sans-serif'

  ctx.fillStyle = theme === 'dark' ? 'rgba(9, 9, 11, 0.92)' : 'rgba(250, 250, 250, 0.94)'
  ctx.fillRect(0, 0, width, height)

  ctx.strokeStyle = palette.gridAxis
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, 0.5)
  ctx.lineTo(width, 0.5)
  ctx.stroke()

  ctx.fillStyle = palette.tick
  ctx.font = `500 10px ${fontFamily}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'

  for (const year of ticks) {
    if (year === YEAR_ZERO || year === PRESENT_YEAR) continue
    const x = yearToX(year, viewport, width, scaleMode)
    const label = formatAxisTickYear(year, viewport, scaleMode)
    const labelW = ctx.measureText(label).width
    if (x < labelW / 2 + 6 || x > width - labelW / 2 - 6) continue
    ctx.fillText(label, x, 8)
  }

  const { timeMin, timeMax } = viewport
  for (const marker of REFERENCE_MARKERS) {
    if (marker.year < timeMin || marker.year > timeMax) continue
    const x = yearToX(marker.year, viewport, width, scaleMode)
    if (x < 4 || x > width - 4) continue
    ctx.fillStyle = palette[marker.lineKey]
    ctx.font = `600 10px ${fontFamily}`
    ctx.fillText(marker.label, x, 8)
  }

  ctx.textAlign = 'left'
}

export function drawTimelineNodes(
  { ctx, width, height, viewport, scaleMode, theme = getCanvasTheme() }: DrawContext,
  layout: TimelineLayout,
  options?: {
    expandedNodeId?: string | null
    timeWindow?: TimeWindow | null
    personalSegment?: PersonalSegment | null
  },
): void {
  const { bands, rows } = layout
  if (bands.length === 0) return

  drawTierBandBackgrounds(ctx, bands, width, layout.plotHeight, height, theme)
  drawPersonalSegmentHighlight(
    ctx,
    width,
    height,
    viewport,
    scaleMode,
    options?.personalSegment ?? null,
    theme,
  )
  drawTimeWindowHighlight(ctx, width, height, viewport, scaleMode, options?.timeWindow ?? null, theme)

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

  drawExpandedSegmentAxis(
    ctx,
    layout,
    viewport,
    scaleMode,
    width,
    options?.expandedNodeId ?? null,
    theme,
  )
}
