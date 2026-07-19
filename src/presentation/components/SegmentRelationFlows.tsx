import { useMemo } from 'react'
import type { TimeScaleMode, ViewportBounds } from '../../data/types/timeline'
import { lineageEdgesForSlugs } from '../../data/evolutionLineage'
import { getCanvasTheme, segmentBarFill } from '../../state/lod/tierColors'
import { demoSlugFromNodeId } from '../../state/segmentUnderlay'
import { visibleBarSpan, type VisibleBarSpan } from '../canvas/barVisibility'
import type { LaidOutNode, TimelineLayout } from '../canvas/tierLayout'

export interface SegmentRelationFlowsProps {
  layout: TimelineLayout
  viewport: ViewportBounds
  scaleMode: TimeScaleMode
  plotWidth: number
  tierLabelWidth: number
  selectedNodeId?: string | null
  expandedNodeId?: string | null
  collectionSourceId?: string | null
}

interface FlowPathItem {
  key: string
  d: string
  stroke: string
  strokeWidth: number
}

function focusNodeIds(
  selectedNodeId: string | null | undefined,
  expandedNodeId: string | null | undefined,
  collectionSourceId: string | null | undefined,
  rows: TimelineLayout['rows'],
): Set<string> {
  const ids = new Set<string>()
  if (selectedNodeId) ids.add(selectedNodeId)
  if (expandedNodeId) ids.add(expandedNodeId)
  if (collectionSourceId) {
    ids.add(collectionSourceId)
    for (const row of rows) {
      if (row.node.metadata?.expansionSourceId === collectionSourceId) {
        ids.add(row.node.id)
      }
    }
  }
  return ids
}

/** Cubic curve between two bar midlines. */
function curveBetween(x0: number, y0: number, x1: number, y1: number): string {
  const dx = x1 - x0
  const dy = y1 - y0
  const absDx = Math.abs(dx)
  const absDy = Math.abs(dy)

  // Overlapping in X: arc sideways so the link stays readable.
  if (absDx < 28) {
    const bulge = Math.max(22, absDy * 0.35 + 16)
    const dir = dy >= 0 ? -1 : 1
    const cx = (x0 + x1) / 2 + dir * Math.min(36, bulge * 0.55)
    return `M ${x0.toFixed(1)} ${y0.toFixed(1)} C ${cx.toFixed(1)} ${y0.toFixed(1)}, ${cx.toFixed(1)} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`
  }

  const c1x = x0 + dx * 0.42
  const c2x = x1 - dx * 0.42
  const lift = Math.sign(dy || -1) * Math.min(14, absDy * 0.12)
  return `M ${x0.toFixed(1)} ${y0.toFixed(1)} C ${c1x.toFixed(1)} ${(y0 + lift).toFixed(1)}, ${c2x.toFixed(1)} ${(y1 - lift).toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`
}

function endpoints(
  fromGeom: VisibleBarSpan,
  fromY: number,
  fromH: number,
  toGeom: VisibleBarSpan,
  toY: number,
  toH: number,
): { x0: number; y0: number; x1: number; y1: number } {
  const y0 = fromY + fromH / 2
  const y1 = toY + toH / 2
  const sequential = fromGeom.barRight <= toGeom.x0 + 4
  const reverse = toGeom.barRight <= fromGeom.x0 + 4

  if (sequential) {
    return {
      x0: Math.min(fromGeom.visRight, fromGeom.barRight - 1),
      y0,
      x1: Math.max(toGeom.visLeft, toGeom.x0 + 1),
      y1,
    }
  }
  if (reverse) {
    return {
      x0: Math.max(fromGeom.visLeft, fromGeom.x0 + 1),
      y0,
      x1: Math.min(toGeom.visRight, toGeom.barRight - 1),
      y1,
    }
  }
  return {
    x0: (fromGeom.visLeft + fromGeom.visRight) / 2,
    y0,
    x1: (toGeom.visLeft + toGeom.visRight) / 2,
    y1,
  }
}

function flowStrokeForRows(
  fromRow: LaidOutNode,
  toRow: LaidOutNode,
  focusIds: Set<string>,
): string {
  const theme = getCanvasTheme()
  const colorRow =
    focusIds.has(toRow.node.id) ? toRow
    : focusIds.has(fromRow.node.id) ? fromRow
    : toRow
  const category = String(colorRow.node.metadata?.category ?? colorRow.node.entity_type)
  return segmentBarFill(colorRow.tier, category, theme, {
    isDetail: colorRow.isDetail,
    isCollection: colorRow.isCollection,
    emphasis: 'emphasized',
  })
}

/**
 * Opt-in SVG lineage flows for evolution / deep-time succession.
 * Drawn only while a segment is selected, detail-expanded, or collection-expanded.
 */
export function SegmentRelationFlows({
  layout,
  viewport,
  scaleMode,
  plotWidth,
  tierLabelWidth,
  selectedNodeId = null,
  expandedNodeId = null,
  collectionSourceId = null,
}: SegmentRelationFlowsProps) {
  const paths = useMemo((): FlowPathItem[] => {
    if (plotWidth <= 0) return []

    const focusIds = focusNodeIds(
      selectedNodeId,
      expandedNodeId,
      collectionSourceId,
      layout.rows,
    )
    if (focusIds.size === 0) return []

    const focusSlugs = new Set<string>()
    for (const id of focusIds) {
      const slug = demoSlugFromNodeId(id)
      if (slug) focusSlugs.add(slug)
    }
    if (focusSlugs.size === 0) return []

    const edges = lineageEdgesForSlugs(focusSlugs)
    if (edges.length === 0) return []

    const rowBySlug = new Map<string, LaidOutNode>()
    for (const row of layout.rows) {
      const slug = demoSlugFromNodeId(row.node.id)
      if (slug) rowBySlug.set(slug, row)
    }

    const items: FlowPathItem[] = []
    for (const [fromSlug, toSlug] of edges) {
      const fromRow = rowBySlug.get(fromSlug)
      const toRow = rowBySlug.get(toSlug)
      if (!fromRow || !toRow) continue

      const fromGeom = visibleBarSpan(
        fromRow.node.time_start,
        fromRow.node.time_end,
        viewport,
        plotWidth,
        scaleMode,
        tierLabelWidth,
        2,
        fromRow.barHeight,
      )
      const toGeom = visibleBarSpan(
        toRow.node.time_start,
        toRow.node.time_end,
        viewport,
        plotWidth,
        scaleMode,
        tierLabelWidth,
        2,
        toRow.barHeight,
      )
      if (!fromGeom || !toGeom) continue

      const { x0, y0, x1, y1 } = endpoints(
        fromGeom,
        fromRow.y,
        fromRow.barHeight,
        toGeom,
        toRow.y,
        toRow.barHeight,
      )
      const strokeWidth = Math.max(
        4,
        Math.round((fromRow.barHeight + toRow.barHeight) / 2),
      )
      items.push({
        key: `${fromSlug}->${toSlug}`,
        d: curveBetween(x0, y0, x1, y1),
        stroke: flowStrokeForRows(fromRow, toRow, focusIds),
        strokeWidth,
      })
    }
    return items
  }, [
    layout.rows,
    viewport,
    scaleMode,
    plotWidth,
    tierLabelWidth,
    selectedNodeId,
    expandedNodeId,
    collectionSourceId,
  ])

  if (paths.length === 0) return null

  return (
    <svg className="segment-relation-flows" aria-hidden width={plotWidth} height="100%">
      {paths.map((p) => (
        <path
          key={p.key}
          className="segment-relation-flow"
          d={p.d}
          style={{ stroke: p.stroke, strokeWidth: p.strokeWidth }}
        />
      ))}
    </svg>
  )
}
