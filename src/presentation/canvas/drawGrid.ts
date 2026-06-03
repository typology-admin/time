import type { TimelineNode, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import {
  computeTimeTicks,
  formatTickYear,
  yearToX,
} from '../../state/timeAxis'
import { assignLanes } from './assignLanes'

export const AXIS_HEIGHT = 28
const LANE_PAD_TOP = 8
const LANE_PAD_BOTTOM = 4
const LANE_GAP = 4
const BAR_HEIGHT_MIN = 12
const BAR_HEIGHT_MAX = 28

export interface DrawContext {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  dpr: number
  viewport: ViewportBounds
  scaleMode: TimeScaleMode
}

export function drawTimelineGrid({ ctx, width, height, viewport, scaleMode }: DrawContext): void {
  const plotBottom = height - AXIS_HEIGHT
  const ticks = computeTimeTicks(viewport, scaleMode)

  for (const year of ticks) {
    const x = yearToX(year, viewport, width, scaleMode)
    ctx.strokeStyle = 'rgba(0,0,0,0.1)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x + 0.5, 0)
    ctx.lineTo(x + 0.5, plotBottom)
    ctx.stroke()
  }

  ctx.strokeStyle = 'rgba(0,0,0,0.18)'
  ctx.beginPath()
  ctx.moveTo(0, plotBottom + 0.5)
  ctx.lineTo(width, plotBottom + 0.5)
  ctx.stroke()

  ctx.fillStyle = '#666'
  ctx.font = '10px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  for (const year of ticks) {
    const x = yearToX(year, viewport, width, scaleMode)
    if (x < 4 || x > width - 4) continue
    ctx.fillText(formatTickYear(year), x, plotBottom + 6)
  }
  ctx.textAlign = 'left'
}

export function drawTimelineNodes(
  { ctx, width, height, viewport, scaleMode }: DrawContext,
  nodes: TimelineNode[],
): void {
  const plotHeight = height - AXIS_HEIGHT
  const laidOut = assignLanes(nodes)
  if (laidOut.length === 0) return

  const laneCount = laidOut[0].laneCount
  const usable = plotHeight - LANE_PAD_TOP - LANE_PAD_BOTTOM - (laneCount - 1) * LANE_GAP
  const barHeight = Math.min(
    BAR_HEIGHT_MAX,
    Math.max(BAR_HEIGHT_MIN, Math.floor(usable / laneCount)),
  )

  for (const { node, lane } of laidOut) {
    const x0 = yearToX(node.time_start, viewport, width, scaleMode)
    const x1 = yearToX(node.time_end, viewport, width, scaleMode)
    const y = LANE_PAD_TOP + lane * (barHeight + LANE_GAP)
    const category = String(node.metadata?.category ?? node.entity_type)
    ctx.fillStyle = categoryColor(category)
    ctx.fillRect(x0, y, Math.max(x1 - x0, 2), barHeight)
    ctx.fillStyle = '#111'
    ctx.font = '11px system-ui, sans-serif'
    ctx.fillText(node.title, x0 + 4, y + barHeight - 3)
  }
}

function categoryColor(category: string): string {
  let hash = 0
  for (let i = 0; i < category.length; i++) hash = category.charCodeAt(i) + ((hash << 5) - hash)
  const hue = Math.abs(hash) % 360
  return `hsl(${hue} 35% 55%)`
}
