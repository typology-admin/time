import type { LodTier, TimelineNode, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import {
  sampleFlowProfilePoints,
  timeflowSeriesForNode,
} from '../../data/timeflowSeries'
import {
  getCanvasTheme,
  segmentBarFill,
  segmentBarStroke,
  segmentColor,
  segmentUnderlayFill,
  segmentUnderlayStroke,
  type CanvasTheme,
  type SegmentBarEmphasis,
} from '../../state/lod/tierColors'

import {
  computeSegmentEdgeFade,
  segmentFillWithEdgeFade,
} from './segmentEdgeFade'
import { yearToX } from '../../state/timeAxis'

/** Bars wider than this use a compact anchored label, not a full-width overlay. */
export const WIDE_BAR_LABEL_MAX_PX = 420

const ANNOTATION_STUB = 8

/** Bars narrower than this get HTML labels on the right; wider bars use in-pill labels. */
export const NARROW_BAR_MAX_PX = 76

function traceVisiblePill(
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  barW: number,
  height: number,
  visStart: number,
  visEnd: number,
): { clipLeft: number; clipRight: number } | null {
  const right = left + barW
  const clipLeft = Math.max(left, visStart)
  const clipRight = Math.min(right, visEnd)
  const visW = clipRight - clipLeft
  if (visW < 1) return null

  const radius = Math.min(height / 2, visW / 2)
  const showLeftCap = left >= visStart - 0.5
  const showRightCap = right <= visEnd + 0.5
  const corners: [number, number, number, number] = [
    showLeftCap ? radius : 0,
    showRightCap ? radius : 0,
    showRightCap ? radius : 0,
    showLeftCap ? radius : 0,
  ]

  ctx.beginPath()
  ctx.roundRect(clipLeft, top, visW, height, corners)
  return { clipLeft, clipRight }
}

function traceUnifiedFlowRibbon(
  ctx: CanvasRenderingContext2D,
  points: { x: number; h: number }[],
  centerY: number,
): void {
  if (points.length < 2) return

  const first = points[0]
  const last = points[points.length - 1]
  const r0 = first.h / 2
  const r1 = last.h / 2
  const leftJoin = first.x + r0
  const rightJoin = last.x - r1

  const topX = (p: { x: number; h: number }) =>
    p.x <= first.x + 0.5 ? leftJoin : p.x >= last.x - 0.5 ? rightJoin : p.x

  ctx.beginPath()
  ctx.moveTo(leftJoin, centerY - r0)
  ctx.arc(leftJoin, centerY, r0, -Math.PI / 2, Math.PI / 2, true)

  for (const p of points) {
    ctx.lineTo(topX(p), centerY + p.h / 2)
  }

  ctx.arc(rightJoin, centerY, r1, Math.PI / 2, -Math.PI / 2, false)

  for (let i = points.length - 1; i >= 0; i--) {
    const p = points[i]
    ctx.lineTo(topX(p), centerY - p.h / 2)
  }

  ctx.closePath()
}

/** Variable-thickness segment driven by a timeflow series (population, activity, etc.). */
export function drawVariableFlowSegment(
  ctx: CanvasRenderingContext2D,
  node: TimelineNode,
  x0: number,
  x1: number,
  y: number,
  maxHeight: number,
  tier: LodTier,
  category: string,
  viewport: ViewportBounds,
  scaleMode: TimeScaleMode,
  width: number,
  theme: CanvasTheme = getCanvasTheme(),
  options?: {
    drawExternalStub?: boolean
    highlighted?: boolean
    isDetail?: boolean
    isCollection?: boolean
    emphasis?: SegmentBarEmphasis
  },
): boolean {
  const series = timeflowSeriesForNode(node)
  if (!series) return false

  const visStart = yearToX(viewport.timeMin, viewport, width, scaleMode)
  const visEnd = yearToX(viewport.timeMax, viewport, width, scaleMode)
  const barLeft = Math.max(x0, visStart)
  const barRight = Math.min(Math.max(x1, x0 + maxHeight), visEnd)
  const profile = sampleFlowProfilePoints(
    node,
    series,
    viewport,
    width,
    scaleMode,
    barLeft,
    barRight,
  )
  if (profile.length < 2) return false

  const emphasis = options?.emphasis ?? (options?.highlighted ? 'emphasized' : 'normal')
  const fillStyle = segmentBarFill(tier, category, theme, {
    isDetail: options?.isDetail,
    isCollection: options?.isCollection,
    emphasis,
  })
  const strokeStyle =
    options?.isCollection || options?.highlighted || emphasis === 'emphasized'
      ? segmentBarStroke(tier, category, theme, true)
      : null

  const centerY = y + maxHeight / 2
  const barRightFull = Math.max(x1, x0 + maxHeight)
  const edgeFade = computeSegmentEdgeFade(node, viewport, x0, barRightFull, visStart, visEnd)

  ctx.save()

  ctx.beginPath()
  traceUnifiedFlowRibbon(ctx, profile, centerY)
  ctx.clip()

  ctx.beginPath()
  traceUnifiedFlowRibbon(ctx, profile, centerY)
  ctx.fillStyle = segmentFillWithEdgeFade(ctx, fillStyle, edgeFade)
  ctx.fill()

  if (strokeStyle) {
    ctx.beginPath()
    traceUnifiedFlowRibbon(ctx, profile, centerY)
    ctx.strokeStyle = strokeStyle
    ctx.lineWidth = options?.isCollection ? 1.5 : 2
    ctx.stroke()
  }

  ctx.restore()

  const barW = Math.max(x1 - x0, maxHeight)
  if (options?.drawExternalStub && barW < NARROW_BAR_MAX_PX) {
    const centerY2 = y + maxHeight / 2
    const stubEnd = Math.min(x1 + ANNOTATION_STUB, width - 4)
    ctx.strokeStyle = segmentColor(tier, category, theme, 0.35)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x1, centerY2)
    ctx.lineTo(stubEnd, centerY2)
    ctx.stroke()
  }

  return true
}

/**
 * Soft rounded band behind ordinary segments in the same LOD row.
 * Uses a fixed corner radius (not a capsule) so tall underlays still read as rectangles.
 */
export function drawUnderlaySegment(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  y: number,
  height: number,
  tier: LodTier,
  category: string,
  viewport: ViewportBounds,
  scaleMode: TimeScaleMode,
  width: number,
  theme: CanvasTheme = getCanvasTheme(),
  options?: {
    highlighted?: boolean
    emphasis?: SegmentBarEmphasis
  },
): void {
  const barW = Math.max(x1 - x0, 24)
  const left = x0
  const top = y
  const right = x0 + barW

  const visStart = yearToX(viewport.timeMin, viewport, width, scaleMode)
  const visEnd = yearToX(viewport.timeMax, viewport, width, scaleMode)
  const clipLeft = Math.max(left, visStart)
  const clipRight = Math.min(right, visEnd)
  const visW = clipRight - clipLeft
  if (visW < 2) return

  const emphasized =
    options?.emphasis === 'emphasized' || options?.highlighted === true
  const showLeftCap = left >= visStart - 0.5
  const showRightCap = right <= visEnd + 0.5
  const radius = Math.min(12, height / 2, visW / 2)
  const corners: [number, number, number, number] = [
    showLeftCap ? radius : 0,
    showRightCap ? radius : 0,
    showRightCap ? radius : 0,
    showLeftCap ? radius : 0,
  ]

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(clipLeft, top, visW, height, corners)
  ctx.fillStyle = segmentUnderlayFill(tier, category, theme, emphasized)
  ctx.fill()
  ctx.strokeStyle = segmentUnderlayStroke(tier, category, theme, emphasized)
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.restore()
}

/**
 * Pill-shaped interval (labels rendered in HTML — see SegmentAnnotations).
 */
export function drawTimeSegment(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  y: number,
  height: number,
  tier: LodTier,
  category: string,
  viewport: ViewportBounds,
  scaleMode: TimeScaleMode,
  width: number,
  theme: CanvasTheme = getCanvasTheme(),
  options?: {
    drawExternalStub?: boolean
    highlighted?: boolean
    isDetail?: boolean
    isCollection?: boolean
    emphasis?: SegmentBarEmphasis
    node?: TimelineNode
  },
): void {
  if (
    options?.node &&
    drawVariableFlowSegment(
      ctx,
      options.node,
      x0,
      x1,
      y,
      height,
      tier,
      category,
      viewport,
      scaleMode,
      width,
      theme,
      options,
    )
  ) {
    return
  }

  const barW = Math.max(x1 - x0, height)
  const left = x0
  const top = y
  const right = x0 + barW

  const visStart = yearToX(viewport.timeMin, viewport, width, scaleMode)
  const visEnd = yearToX(viewport.timeMax, viewport, width, scaleMode)
  const clipLeft = Math.max(left, visStart)
  const clipRight = Math.min(right, visEnd)
  if (clipRight - clipLeft < 2) return

  const emphasis = options?.emphasis ?? (options?.highlighted ? 'emphasized' : 'normal')
  const fillStyle = segmentBarFill(tier, category, theme, {
    isDetail: options?.isDetail,
    isCollection: options?.isCollection,
    emphasis,
  })
  const edgeFade = options?.node
    ? computeSegmentEdgeFade(options.node, viewport, left, right, visStart, visEnd)
    : null

  ctx.save()

  const visible = traceVisiblePill(ctx, left, top, barW, height, visStart, visEnd)
  if (!visible) {
    ctx.restore()
    return
  }
  ctx.clip()

  traceVisiblePill(ctx, left, top, barW, height, visStart, visEnd)
  ctx.fillStyle = segmentFillWithEdgeFade(ctx, fillStyle, edgeFade)
  ctx.fill()

  const radius = height / 2
  const visW = visible.clipRight - visible.clipLeft
  const showLeftCap = left >= visStart - 0.5
  const showRightCap = right <= visEnd + 0.5
  const strokeRadius = Math.min(radius, visW / 2)
  const strokeCorners: [number, number, number, number] = [
    showLeftCap ? Math.max(strokeRadius - 0.5, 0) : 0,
    showRightCap ? Math.max(strokeRadius - 0.5, 0) : 0,
    showRightCap ? Math.max(strokeRadius - 0.5, 0) : 0,
    showLeftCap ? Math.max(strokeRadius - 0.5, 0) : 0,
  ]

  if (options?.isCollection) {
    ctx.strokeStyle = segmentBarStroke(tier, category, theme, true)
    ctx.lineWidth = 1.5
    ctx.setLineDash([4, 3])
    ctx.beginPath()
    ctx.roundRect(
      visible.clipLeft + 0.5,
      top + 0.5,
      visW - 1,
      height - 1,
      strokeCorners,
    )
    ctx.stroke()
    ctx.setLineDash([])
  } else if (options?.highlighted || emphasis === 'emphasized') {
    ctx.strokeStyle = segmentBarStroke(tier, category, theme, true)
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(
      visible.clipLeft + 0.5,
      top + 0.5,
      visW - 1,
      height - 1,
      strokeCorners,
    )
    ctx.stroke()
  }

  ctx.restore()

  if (options?.drawExternalStub && barW < NARROW_BAR_MAX_PX) {
    const centerY = top + height / 2
    const stubEnd = Math.min(right + ANNOTATION_STUB, width - 4)
    ctx.strokeStyle = segmentColor(tier, category, theme, 0.35)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(right, centerY)
    ctx.lineTo(stubEnd, centerY)
    ctx.stroke()
  }
}
