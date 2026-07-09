import type { TimelineNode, ViewportBounds } from '../../data/types/timeline'

export interface SegmentEdgeFade {
  fadeLeft: boolean
  fadeRight: boolean
  fadePx: number
  visibleLeft: number
  visibleRight: number
}

/** When a bar continues past the viewport, soften its clipped edge(s). */
export function computeSegmentEdgeFade(
  _node: TimelineNode,
  _viewport: ViewportBounds,
  barLeft: number,
  barRight: number,
  visStart: number,
  visEnd: number,
): SegmentEdgeFade | null {
  const visibleLeft = Math.max(barLeft, visStart)
  const visibleRight = Math.min(barRight, visEnd)
  const visibleW = visibleRight - visibleLeft
  if (visibleW < 8) return null

  const clipLeft = barLeft < visStart - 0.5
  const clipRight = barRight > visEnd + 0.5
  if (!clipLeft && !clipRight) return null

  const fadePx = Math.min(48, Math.max(12, visibleW * 0.18))
  if (visibleW < fadePx * 2.4) return null

  return { fadeLeft: clipLeft, fadeRight: clipRight, fadePx, visibleLeft, visibleRight }
}

function withFillAlpha(fill: string, alpha: number): string {
  const match = fill.match(/^hsla\((\d+),\s*([\d.]+)%,\s*([\d.]+)%,\s*[\d.]+\)$/)
  if (match) {
    return `hsla(${match[1]}, ${match[2]}%, ${match[3]}%, ${alpha})`
  }
  return fill
}

/** Horizontal fill gradient that fades to transparent at clipped edges. */
export function segmentFillWithEdgeFade(
  ctx: CanvasRenderingContext2D,
  solidFill: string,
  fade: SegmentEdgeFade | null,
): string | CanvasGradient {
  if (!fade) return solidFill

  const span = fade.visibleRight - fade.visibleLeft
  const transparent = withFillAlpha(solidFill, 0)
  const grad = ctx.createLinearGradient(fade.visibleLeft, 0, fade.visibleRight, 0)

  if (fade.fadeLeft) {
    const w = Math.min(fade.fadePx, span * 0.42)
    grad.addColorStop(0, transparent)
    grad.addColorStop(w / span, solidFill)
  } else {
    grad.addColorStop(0, solidFill)
  }

  if (fade.fadeRight) {
    const w = Math.min(fade.fadePx, span * 0.42)
    grad.addColorStop(1 - w / span, solidFill)
    grad.addColorStop(1, transparent)
  } else {
    grad.addColorStop(1, solidFill)
  }

  return grad
}
