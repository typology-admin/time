import type { TimelineNode, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import { assignLanes } from './assignLanes'

const GRID_MAJOR_PX = 64
const GRID_MINOR_PX = 16
const LANE_PAD_TOP = 8
const LANE_PAD_BOTTOM = 8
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

function yearToX(year: number, viewport: ViewportBounds, width: number, mode: TimeScaleMode): number {
  const { timeMin, timeMax } = viewport
  const span = timeMax - timeMin
  if (span <= 0) return 0
  let t: number
  if (mode === 'log' && timeMin > 0) {
    const logMin = Math.log10(timeMin)
    const logMax = Math.log10(timeMax)
    t = (Math.log10(Math.max(year, 1)) - logMin) / (logMax - logMin)
  } else {
    t = (year - timeMin) / span
  }
  return t * width
}

export function drawTimelineGrid({ ctx, width, height, viewport, scaleMode }: DrawContext): void {
  ctx.strokeStyle = 'rgba(0,0,0,0.06)'
  ctx.lineWidth = 1
  for (let x = 0; x <= width; x += GRID_MINOR_PX) {
    ctx.beginPath()
    ctx.moveTo(x + 0.5, 0)
    ctx.lineTo(x + 0.5, height)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.12)'
  for (let x = 0; x <= width; x += GRID_MAJOR_PX) {
    ctx.beginPath()
    ctx.moveTo(x + 0.5, 0)
    ctx.lineTo(x + 0.5, height)
    ctx.stroke()
  }
  void viewport
  void scaleMode
}

export function drawTimelineNodes(
  { ctx, width, height, viewport, scaleMode }: DrawContext,
  nodes: TimelineNode[],
): void {
  const laidOut = assignLanes(nodes)
  if (laidOut.length === 0) return

  const laneCount = laidOut[0].laneCount
  const usable = height - LANE_PAD_TOP - LANE_PAD_BOTTOM - (laneCount - 1) * LANE_GAP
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
