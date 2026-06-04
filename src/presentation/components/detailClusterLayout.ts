import { detailLabelPrefix } from '../../data/segmentDetails'
import type { SegmentDetailKind } from '../../data/segmentDetails'
import type { ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import {
  expandedGroupBounds,
  type ExpandedGroupBounds,
} from '../../state/segmentAgeAxis'
import { formatTickYear, yearToX } from '../../state/timeAxis'
import { WIDE_BAR_LABEL_MAX_PX } from '../canvas/drawSegments'
import type { LaidOutNode, TimelineLayout } from '../canvas/tierLayout'

export const PARENT_THUMB_SIZE = 36
const THUMB_INSET = 6

const CLUSTER_MAX_ITEMS = 14
const CLUSTER_MAX_WIDTH = 168
const CLUSTER_LINE_H = 15
const CLUSTER_HEADER_H = 16
const CLUSTER_PAD = 6
const SEGMENT_START_VISIBLE_PAD = 8

export interface DetailClusterItem {
  id: string
  title: string
  short: string
  kind: SegmentDetailKind | 'event'
}

export interface DetailClusterAnnotation {
  key: string
  timeLabel: string
  left: number
  top: number
  maxWidth: number
  maxHeight: number
  items: DetailClusterItem[]
  overflow: number
}

export interface ParentChromeLayout {
  labelLeft: number
  top: number
  height: number
  maxWidth: number
  barStartX: number
  barStartOffScreen: boolean
  thumbLeft: number
  thumbTop: number
}

function clusterTimeKey(row: LaidOutNode): string {
  const s = row.node.time_start
  const e = row.node.time_end
  if (Math.abs(e - s) < 0.25) return `y${Math.round(s)}`
  return `r${Math.round(s * 2) / 2}-${Math.round(e * 2) / 2}`
}

function clusterTimeLabel(rows: LaidOutNode[]): string {
  const s = rows[0].node.time_start
  const e = rows[0].node.time_end
  if (Math.abs(e - s) < 0.25) return formatTickYear(s)
  return `${formatTickYear(s)} – ${formatTickYear(e)}`
}

function shortTitle(title: string, maxLen = 32): string {
  if (title.length <= maxLen) return title
  return `${title.slice(0, maxLen - 1)}…`
}

function clusterHeight(itemCount: number): number {
  const lines = Math.min(itemCount, CLUSTER_MAX_ITEMS)
  return CLUSTER_HEADER_H + lines * CLUSTER_LINE_H + CLUSTER_PAD * 2
}

/** Match canvas bar geometry (see drawSegments / hitTestSegment). */
function rowBarGeom(
  row: LaidOutNode,
  viewport: ViewportBounds,
  plotWidth: number,
  scaleMode: TimeScaleMode,
): { x0: number; x1: number; centerX: number; y: number; yBottom: number; barH: number } {
  const x0 = yearToX(row.node.time_start, viewport, plotWidth, scaleMode)
  const x1 = yearToX(row.node.time_end, viewport, plotWidth, scaleMode)
  const barW = Math.max(x1 - x0, row.barHeight)
  return {
    x0,
    x1: x0 + barW,
    centerX: x0 + barW / 2,
    y: row.y,
    yBottom: row.y + row.barHeight,
    barH: row.barHeight,
  }
}

interface Box {
  l: number
  t: number
  r: number
  b: number
}

function overlaps(a: Box, b: Box, gap = 3): boolean {
  return a.l < b.r + gap && a.r > b.l - gap && a.t < b.b + gap && a.b > b.t - gap
}

/** Thumb + name label for an expanded parent segment. */
export function expandedParentChrome(
  parentRow: LaidOutNode,
  viewport: ViewportBounds,
  plotWidth: number,
  scaleMode: TimeScaleMode,
  tierLabelWidth: number,
  bounds?: ExpandedGroupBounds | null,
): ParentChromeLayout {
  const { x0, x1 } = rowBarGeom(parentRow, viewport, plotWidth, scaleMode)
  const barW = x1 - x0
  const visLeft = Math.max(x0, tierLabelWidth)
  const barStartOffScreen = x0 < tierLabelWidth + SEGMENT_START_VISIBLE_PAD

  const thumbTop = parentRow.y + (parentRow.barHeight - PARENT_THUMB_SIZE) / 2
  let thumbLeft: number
  let labelLeft: number

  if (barStartOffScreen) {
    thumbLeft = Math.max(tierLabelWidth + 2, visLeft - PARENT_THUMB_SIZE - THUMB_INSET)
    labelLeft = thumbLeft + PARENT_THUMB_SIZE + THUMB_INSET
  } else {
    thumbLeft = Math.max(x0 - PARENT_THUMB_SIZE - THUMB_INSET, tierLabelWidth + 2)
    labelLeft = barW > WIDE_BAR_LABEL_MAX_PX ? visLeft + 4 : Math.max(x0 + 4, visLeft + 4)
    if (labelLeft < thumbLeft + PARENT_THUMB_SIZE + 4) {
      labelLeft = thumbLeft + PARENT_THUMB_SIZE + THUMB_INSET
    }
  }

  const innerRight = bounds ? bounds.x1 - 8 : plotWidth - 8
  const maxWidth = Math.max(48, innerRight - labelLeft)

  return {
    labelLeft,
    top: parentRow.y,
    height: parentRow.barHeight,
    maxWidth,
    barStartX: x0,
    barStartOffScreen,
    thumbLeft,
    thumbTop,
  }
}

/** @deprecated Use expandedParentChrome */
export function parentLabelLayout(
  parentRow: LaidOutNode,
  viewport: ViewportBounds,
  plotWidth: number,
  scaleMode: TimeScaleMode,
  tierLabelWidth: number,
  bounds?: ExpandedGroupBounds | null,
): Omit<ParentChromeLayout, 'thumbLeft' | 'thumbTop'> & {
  labelLeft: number
  top: number
  height: number
  maxWidth: number
  barStartX: number
  barStartOffScreen: boolean
} {
  const c = expandedParentChrome(parentRow, viewport, plotWidth, scaleMode, tierLabelWidth, bounds)
  return {
    labelLeft: c.labelLeft,
    top: c.top,
    height: c.height,
    maxWidth: c.maxWidth,
    barStartX: c.barStartX,
    barStartOffScreen: c.barStartOffScreen,
  }
}

export function layoutDetailClusters(
  layout: TimelineLayout,
  expandedNodeId: string | null,
  viewport: ViewportBounds,
  plotWidth: number,
  scaleMode: TimeScaleMode,
  tierLabelWidth: number,
): DetailClusterAnnotation[] {
  if (!expandedNodeId || plotWidth <= 0) return []

  const bounds = expandedGroupBounds(layout.rows, expandedNodeId, viewport, plotWidth, scaleMode)
  if (!bounds) return []

  const detailRows = layout.rows.filter(
    (r) => r.isDetail && segmentParentIdFromRow(r) === expandedNodeId,
  )
  if (detailRows.length === 0) return []

  const byKey = new Map<string, LaidOutNode[]>()
  for (const row of detailRows) {
    const key = clusterTimeKey(row)
    const list = byKey.get(key) ?? []
    list.push(row)
    byKey.set(key, list)
  }

  const zoneTop = Math.min(...detailRows.map((r) => r.y))
  const zoneBottom = bounds.detailsBottom
  const innerLeft = Math.max(bounds.x0, tierLabelWidth) + 4
  const innerRight = bounds.x1 - 8
  const innerW = Math.max(innerRight - innerLeft, 40)

  const drafts = [...byKey.entries()].map(([key, rows]) => {
    const geoms = rows.map((r) => rowBarGeom(r, viewport, plotWidth, scaleMode))
    const anchorX = geoms.reduce((s, g) => s + g.centerX, 0) / geoms.length
    const bandTop = Math.min(...geoms.map((g) => g.y))
    const bandBottom = Math.max(...geoms.map((g) => g.yBottom))
    const bandH = bandBottom - bandTop
    const sorted = [...rows].sort((a, b) => a.node.title.localeCompare(b.node.title))
    const items: DetailClusterItem[] = sorted.map((r) => ({
      id: r.node.id,
      title: r.node.title,
      short: shortTitle(`${detailLabelPrefix(r.node)}${r.node.title}`, 36),
      kind: (r.node.metadata?.detailKind as SegmentDetailKind) ?? 'event',
    }))
    const overflow = Math.max(0, items.length - CLUSTER_MAX_ITEMS)
    const visible = items.slice(0, CLUSTER_MAX_ITEMS)
    const maxWidth = Math.min(CLUSTER_MAX_WIDTH, innerW)
    const h = clusterHeight(visible.length + (overflow > 0 ? 1 : 0))

    return {
      key,
      timeLabel: clusterTimeLabel(rows),
      anchorX,
      bandTop,
      bandH,
      maxWidth,
      maxHeight: h,
      items: visible,
      overflow,
    }
  })

  drafts.sort((a, b) => a.anchorX - b.anchorX)

  const placed: Box[] = []
  const out: DetailClusterAnnotation[] = []

  for (const d of drafts) {
    const w = d.maxWidth
    const h = d.maxHeight
    let left = Math.max(innerLeft, Math.min(d.anchorX - w / 2, innerRight - w))
    let top =
      d.bandH >= h ? d.bandTop + (d.bandH - h) / 2 : d.bandTop

    top = Math.max(zoneTop, Math.min(top, zoneBottom - h))

    for (let guard = 0; guard < 24; guard++) {
      const box: Box = { l: left, t: top, r: left + w, b: top + h }
      if (!placed.some((p) => overlaps(p, box))) {
        placed.push(box)
        out.push({
          key: d.key,
          timeLabel: d.timeLabel,
          left,
          top,
          maxWidth: w,
          maxHeight: h,
          items: d.items,
          overflow: d.overflow,
        })
        break
      }
      top += h + 2
      left = Math.max(innerLeft, Math.min(d.anchorX - w / 2, innerRight - w))
      if (top + h > zoneBottom) {
        top = zoneTop
      }
    }
  }

  return out
}

function segmentParentIdFromRow(row: LaidOutNode): string {
  const parent = row.node.metadata?.parentId
  return typeof parent === 'string' ? parent : row.node.id
}

export function constrainParentPill(
  bounds: ExpandedGroupBounds,
  labelLeft: number,
  tierLabelWidth: number,
): { left: number; maxWidth: number } {
  const innerRight = bounds.x1 - 8
  const left = Math.max(labelLeft, tierLabelWidth + 4)
  const maxWidth = Math.max(48, innerRight - left)
  return { left, maxWidth }
}

/** @deprecated Use expandedParentChrome */
export function thumbnailPlacement(
  parentRow: LaidOutNode,
  label: { thumbLeft?: number; labelLeft: number; barStartOffScreen: boolean; barStartX: number },
  tierLabelWidth: number,
  thumbSize: number,
  inset: number,
): { left: number; top: number } {
  const top = parentRow.y + (parentRow.barHeight - thumbSize) / 2
  if ('thumbLeft' in label && label.thumbLeft != null) {
    return { left: label.thumbLeft, top }
  }
  if (label.barStartOffScreen) {
    return { left: Math.max(label.labelLeft - thumbSize - inset, tierLabelWidth + 2), top }
  }
  return { left: Math.max(label.barStartX - thumbSize - inset, tierLabelWidth + 2), top }
}
