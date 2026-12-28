import type { PersonalSegment } from '../../data/types/personalSegment'
import type { TimeWindow } from '../../data/types/timeWindow'
import type { ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import {
  expandedGroupBottom,
  expandedGroupBounds,
  computeSegmentAxisTicks,
  formatSegmentAxisLabel,
  SEGMENT_AXIS_GAP,
  SEGMENT_AXIS_HEIGHT,
  segmentAxisTitle,
} from '../../state/segmentAgeAxis'
import {
  canvasPalette,
  getCanvasTheme,
  tierBandFill,
  type CanvasTheme,
} from '../../state/lod/tierColors'
import {
  computeAxisTicks,
  computeGridTicks,
  DAY_YEARS,
  formatAxisTickYear,
  yearToX,
} from '../../state/timeAxis'
import { isNearPresent, presentFractionalYear, presentNowLabel } from '../../state/presentTime'
import { effectiveTimeEnd } from '../../state/effectiveNodeTime'

const YEAR_ZERO = 0

const REFERENCE_MARKERS: Array<{ year: number; label: string; lineKey: 'gridOrigin' | 'gridNow' }> = [
  { year: YEAR_ZERO, label: '0', lineKey: 'gridOrigin' },
]

function referenceMarkers(viewport: ViewportBounds): Array<{
  year: number
  label: string
  lineKey: 'gridOrigin' | 'gridNow'
}> {
  const now = presentFractionalYear()
  const span = viewport.timeMax - viewport.timeMin
  const nowLabel = span <= 2.5 ? presentNowLabel() : 'Now'
  const markers = [...REFERENCE_MARKERS]
  if (now >= viewport.timeMin && now <= viewport.timeMax) {
    markers.push({ year: now, label: nowLabel, lineKey: 'gridNow' })
  }
  return markers
}

function drawReferenceMarkerLine(
  ctx: CanvasRenderingContext2D,
  x: number,
  gridBottom: number,
  strokeStyle: string,
  gridTop = 0,
): void {
  ctx.save()
  ctx.strokeStyle = strokeStyle
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(x + 0.5, gridTop)
  ctx.lineTo(x + 0.5, gridBottom)
  ctx.stroke()
  ctx.restore()
}
import { drawTimeSegment, drawUnderlaySegment, NARROW_BAR_MAX_PX } from './drawSegments'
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
  /** Plot-space Y where the visible viewport starts (for viewport-sized canvases). */
  gridTop?: number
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
  if (bands.length === 0) return

  const holistic = bands.every((b) => b.holistic)
  if (holistic) {
    const band = bands[0]
    ctx.fillStyle = tierBandFill(band.tier, theme)
    ctx.globalAlpha = 0.35
    ctx.fillRect(0, band.yTop, width, band.height)
    ctx.globalAlpha = 1
  } else {
    for (const band of bands) {
      const { yTop, height: bandHeight, tier } = band
      ctx.fillStyle = tierBandFill(tier, theme)
      ctx.fillRect(0, yTop, width, bandHeight)
    }
  }

  const fillBottom = Math.max(plotHeight, canvasHeight)
  if (bands.length > 0 && fillBottom > 0) {
    const last = bands[bands.length - 1]
    const lastBottom = last.yTop + last.height
    if (fillBottom > lastBottom) {
      ctx.fillStyle = tierBandFill(last.tier, theme)
      ctx.globalAlpha = holistic ? 0.35 : 1
      ctx.fillRect(0, lastBottom, width, fillBottom - lastBottom)
      ctx.globalAlpha = 1
    }
  }
}

/** Spotlight band on the plot, drawn before segment bars so bars stay on top. */
export function drawPersonalSegmentSpotlight(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  viewport: ViewportBounds,
  scaleMode: TimeScaleMode,
  segment: PersonalSegment | null,
  theme: CanvasTheme = getCanvasTheme(),
): void {
  if (!segment || segment.enabled === false) return
  const endYear = effectiveTimeEnd(segment.endYear, 'person')
  const x0 = yearToX(segment.birthYear, viewport, width, scaleMode)
  const x1 = yearToX(endYear, viewport, width, scaleMode)
  const left = Math.max(0, Math.min(x0, x1))
  const right = Math.min(width, Math.max(x0, x1))
  if (right - left < 1) return

  ctx.save()
  ctx.fillStyle =
    theme === 'dark' ? 'rgba(6, 6, 8, 0.88)' : 'rgba(255, 255, 255, 0.82)'
  ctx.fillRect(left, 0, right - left, height)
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
  const axisTop = bottom + (layout.highlightRevealHeight ?? 0) + SEGMENT_AXIS_GAP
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

  const title = segmentAxisTitle(parent.node)
  ctx.fillStyle = palette.tick
  ctx.font = `600 8px ${fontFamily}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  const titleX = left + 4
  const titleW = ctx.measureText(title).width
  ctx.fillText(title, titleX, axisTop + axisH / 2)

  const ticks = computeSegmentAxisTicks(
    parent.node,
    viewport,
    width,
    scaleMode,
    barW,
    titleW + 10,
  )

  ctx.font = `500 9px ${fontFamily}`
  ctx.textAlign = 'center'

  const occupied: Array<{ left: number; right: number }> = [
    { left: titleX - 2, right: titleX + titleW + 6 },
  ]

  for (const year of ticks) {
    const tx = yearToX(year, viewport, width, scaleMode)
    const label = formatSegmentAxisLabel(year, parent.node)
    const labelW = ctx.measureText(label).width
    const labelLeft = tx - labelW / 2
    const labelRight = tx + labelW / 2
    if (labelRight < left + 2 || labelLeft > left + barW - 2) continue
    const overlaps = occupied.some(
      (region) => labelLeft < region.right + 2 && labelRight > region.left - 2,
    )
    if (overlaps) continue
    ctx.fillText(label, tx, axisTop + axisH / 2)
    occupied.push({ left: labelLeft, right: labelRight })
  }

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
  gridTop = 0,
  theme = getCanvasTheme(),
}: DrawContext): void {
  const palette = canvasPalette(theme)
  const ticks = computeGridTicks(viewport, scaleMode)
  /** Vertical grid lines span the visible painted canvas (at least viewport height). */
  const gridBottom = gridHeight ?? Math.max(height, plotHeight)

  for (const tick of ticks) {
    const x = yearToX(tick.time, viewport, width, scaleMode)
    ctx.strokeStyle = tick.major ? palette.gridMajor : palette.gridMinor
    ctx.lineWidth = tick.major ? 1.5 : 0.75
    ctx.beginPath()
    ctx.moveTo(x + 0.5, gridTop)
    ctx.lineTo(x + 0.5, gridBottom)
    ctx.stroke()
  }

  const { timeMin, timeMax } = viewport
  for (const marker of referenceMarkers(viewport)) {
    if (marker.year < timeMin || marker.year > timeMax) continue
    const x = yearToX(marker.year, viewport, width, scaleMode)
    if (x < -2 || x > width + 2) continue
    drawReferenceMarkerLine(ctx, x, gridBottom, palette[marker.lineKey], gridTop)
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

  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'

  const labelPad = 10
  const { timeMin, timeMax } = viewport
  const markers = referenceMarkers(viewport).filter((marker) => {
    if (marker.year < timeMin || marker.year > timeMax) return false
    const x = yearToX(marker.year, viewport, width, scaleMode)
    return x >= 4 && x <= width - 4
  })

  ctx.font = `600 10px ${fontFamily}`
  const reserved = markers.map((marker) => {
    const x = yearToX(marker.year, viewport, width, scaleMode)
    const labelW = ctx.measureText(marker.label).width
    return { left: x - labelW / 2 - labelPad, right: x + labelW / 2 + labelPad }
  })

  ctx.fillStyle = palette.tick
  ctx.font = `500 10px ${fontFamily}`
  let lastLabelRight = -Infinity
  for (const year of ticks) {
    if (year === YEAR_ZERO || isNearPresent(year, DAY_YEARS)) continue
    const x = yearToX(year, viewport, width, scaleMode)
    const label = formatAxisTickYear(year, viewport, scaleMode)
    const labelW = ctx.measureText(label).width
    const labelLeft = x - labelW / 2
    const labelRight = x + labelW / 2
    if (labelLeft < 4 || labelRight > width - 4) continue
    if (labelLeft < lastLabelRight + labelPad) continue
    if (reserved.some((band) => labelRight > band.left && labelLeft < band.right)) continue
    ctx.fillText(label, x, 8)
    lastLabelRight = labelRight
  }

  for (const marker of markers) {
    const x = yearToX(marker.year, viewport, width, scaleMode)
    ctx.fillStyle = palette[marker.lineKey]
    ctx.font = `600 10px ${fontFamily}`
    ctx.fillText(marker.label, x, 8)
  }

  ctx.textAlign = 'left'
}

function backdropVeilStops(theme: CanvasTheme): [number, number, number] {
  return theme === 'dark' ? [0.55, 0.72, 0.88] : [0.55, 0.72, 0.88]
}

function backdropVeilColor(alpha: number, theme: CanvasTheme): string {
  if (typeof document !== 'undefined') {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--background').trim()
    if (raw) return `hsl(${raw} / ${alpha})`
  }
  return theme === 'dark' ? `rgba(9, 9, 11, ${alpha})` : `rgba(255, 255, 255, ${alpha})`
}

/** Expanded-segment portrait backdrop — drawn beneath parent bar and detail sub-rows. */
export function drawExpandedSegmentBackdrop(
  ctx: CanvasRenderingContext2D,
  layout: TimelineLayout,
  expandedNodeId: string | null,
  viewport: ViewportBounds,
  scaleMode: TimeScaleMode,
  width: number,
  tierLabelWidth: number,
  image: HTMLImageElement | null,
  theme: CanvasTheme = getCanvasTheme(),
): void {
  if (!expandedNodeId) return

  const bounds = expandedGroupBounds(
    layout.rows,
    expandedNodeId,
    viewport,
    width,
    scaleMode,
    layout.highlightRevealHeight ?? 0,
  )
  if (!bounds) return

  const left = Math.max(bounds.x0, tierLabelWidth)
  const top = bounds.yTop
  const w = Math.max(0, bounds.x1 - left)
  const h = bounds.yBottom - bounds.yTop
  if (w <= 4 || h <= 4) return

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(left, top, w, h, 8)
  ctx.clip()

  if (image) {
    const scale = Math.max(w / image.width, h / image.height)
    const drawW = image.width * scale
    const drawH = image.height * scale
    const dx = left + (w - drawW) / 2
    const dy = top + (h - drawH) * 0.2

    ctx.globalAlpha = theme === 'dark' ? 0.14 : 0.22
    ctx.drawImage(image, dx, dy, drawW, drawH)
    ctx.globalAlpha = 1
  }

  const [a0, a1, a2] = backdropVeilStops(theme)
  const veil = ctx.createLinearGradient(left, top, left, top + h)
  veil.addColorStop(0, backdropVeilColor(a0, theme))
  veil.addColorStop(0.45, backdropVeilColor(a1, theme))
  veil.addColorStop(1, backdropVeilColor(a2, theme))
  ctx.fillStyle = veil
  ctx.fillRect(left, top, w, h)

  ctx.restore()
}

export function drawTimelineNodes(
  { ctx, width, height, viewport, scaleMode, theme = getCanvasTheme() }: DrawContext,
  layout: TimelineLayout,
  options?: {
    expandedNodeId?: string | null
    timeWindow?: TimeWindow | null
    personalSegment?: PersonalSegment | null
    tierLabelWidth?: number
    expandedBackdropImage?: HTMLImageElement | null
    viewTop?: number
    viewBottom?: number
  },
): void {
  const { bands, rows } = layout
  if (bands.length === 0) return
  const viewTop = options?.viewTop
  const viewBottom = options?.viewBottom
  const rowVisible = (y: number, barHeight: number) =>
    viewTop == null || viewBottom == null || (y + barHeight >= viewTop && y <= viewBottom)

  drawTierBandBackgrounds(ctx, bands, width, layout.plotHeight, height, theme)
  drawPersonalSegmentSpotlight(
    ctx,
    width,
    height,
    viewport,
    scaleMode,
    options?.personalSegment ?? null,
    theme,
  )
  drawTimeWindowHighlight(ctx, width, height, viewport, scaleMode, options?.timeWindow ?? null, theme)

  drawExpandedSegmentBackdrop(
    ctx,
    layout,
    options?.expandedNodeId ?? null,
    viewport,
    scaleMode,
    width,
    options?.tierLabelWidth ?? 0,
    options?.expandedBackdropImage ?? null,
    theme,
  )

  const underlays = rows.filter((r) => r.isUnderlay)
  const foreground = rows.filter((r) => !r.isUnderlay)

  for (const row of underlays) {
    const { node, y, barHeight, isSelected, isExpandedParent, emphasis } = row
    if (!rowVisible(y, barHeight)) continue
    const x0 = yearToX(node.time_start, viewport, width, scaleMode)
    const x1 = yearToX(node.time_end, viewport, width, scaleMode)
    const category = String(node.metadata?.category ?? node.entity_type)
    drawUnderlaySegment(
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
        highlighted: isSelected || isExpandedParent || emphasis === 'emphasized',
        emphasis:
          emphasis === 'emphasized'
            ? 'emphasized'
            : emphasis === 'dimmed'
              ? 'dimmed'
              : isSelected || isExpandedParent
                ? 'emphasized'
                : 'normal',
      },
    )
  }

  for (const row of foreground) {
    const { node, y, barHeight, isDetail, isCollection, isSelected, isExpandedParent, emphasis } = row
    if (!rowVisible(y, barHeight)) continue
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
        highlighted: isSelected || isExpandedParent || emphasis === 'emphasized',
        emphasis:
          emphasis === 'emphasized'
            ? 'emphasized'
            : emphasis === 'dimmed'
              ? 'dimmed'
              : isSelected || isExpandedParent
                ? 'emphasized'
                : 'normal',
        isDetail,
        isCollection,
        node,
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
