import type { LodTier, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import {
  getCanvasTheme,
  segmentBarFill,
  segmentBarStroke,
  segmentColor,
  type CanvasTheme,
  type SegmentBarEmphasis,
} from '../../state/lod/tierColors'

/** Bars wider than this use a compact anchored label, not a full-width overlay. */
export const WIDE_BAR_LABEL_MAX_PX = 420
import { yearToX } from '../../state/timeAxis'

const ANNOTATION_STUB = 8

/** Bars narrower than this get HTML labels on the right; wider bars use in-pill labels. */
export const NARROW_BAR_MAX_PX = 76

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
  },
): void {
  const barW = Math.max(x1 - x0, height)
  const radius = height / 2
  const left = x0
  const top = y
  const right = x0 + barW

  const visStart = yearToX(viewport.timeMin, viewport, width, scaleMode)
  const visEnd = yearToX(viewport.timeMax, viewport, width, scaleMode)
  const clipLeft = Math.max(left, visStart)
  const clipRight = Math.min(right, visEnd)
  if (clipRight - clipLeft < 2) return

  ctx.save()

  ctx.beginPath()
  ctx.roundRect(left, top, barW, height, radius)
  const emphasis = options?.emphasis ?? (options?.highlighted ? 'emphasized' : 'normal')
  ctx.fillStyle = segmentBarFill(tier, category, theme, {
    isDetail: options?.isDetail,
    isCollection: options?.isCollection,
    emphasis,
  })
  ctx.fill()

  if (options?.isCollection) {
    ctx.strokeStyle = segmentBarStroke(tier, category, theme, true)
    ctx.lineWidth = 1.5
    ctx.setLineDash([4, 3])
    ctx.beginPath()
    ctx.roundRect(left + 0.5, top + 0.5, barW - 1, height - 1, Math.max(radius - 0.5, 0))
    ctx.stroke()
    ctx.setLineDash([])
  } else if (options?.highlighted || emphasis === 'emphasized') {
    ctx.strokeStyle = segmentBarStroke(tier, category, theme, true)
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(left + 0.5, top + 0.5, barW - 1, height - 1, Math.max(radius - 0.5, 0))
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
