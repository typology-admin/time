import type { ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import { collectionGroupPath } from '../../data/types/collectionGroup'
import { yearToX } from '../../state/timeAxis'
import type { LaidOutNode, TimelineLayout } from '../canvas/tierLayout'

const GROUP_HEADER_HEIGHT = 18
const GROUP_BLOCK_GAP = 6

export interface CollectionGroupHeader {
  key: string
  label: string
  sublabel: string | null
  memberCount: number
  left: number
  top: number
  width: number
}

function outerGroupKey(row: LaidOutNode): string {
  const path = collectionGroupPath(row.node.metadata)
  return path[0]?.id ?? 'ungrouped'
}

function groupHeaderLabel(row: LaidOutNode): { label: string; sublabel: string | null } {
  const path = collectionGroupPath(row.node.metadata)
  if (path.length === 0) return { label: 'Related', sublabel: null }
  if (path.length === 1) return { label: path[0].label, sublabel: null }
  return { label: path[0].label, sublabel: path[1].label }
}

export function layoutCollectionGroupHeaders(
  layout: TimelineLayout,
  collectionSourceId: string | null,
  viewport: ViewportBounds,
  plotWidth: number,
  scaleMode: TimeScaleMode,
  tierLabelWidth: number,
): CollectionGroupHeader[] {
  if (!collectionSourceId) return []

  const collectionRows = layout.rows.filter(
    (r) =>
      r.isCollection &&
      r.node.metadata?.expansionSourceId === collectionSourceId,
  )
  if (!collectionRows.length) return []

  const byOuter = new Map<string, LaidOutNode[]>()
  for (const row of collectionRows) {
    const key = outerGroupKey(row)
    const list = byOuter.get(key) ?? []
    list.push(row)
    byOuter.set(key, list)
  }

  const headers: CollectionGroupHeader[] = []
  for (const [key, rows] of byOuter) {
    rows.sort((a, b) => a.y - b.y)
    const first = rows[0]
    const { label, sublabel } = groupHeaderLabel(first)

    const xs = rows.flatMap((r) => {
      const x0 = yearToX(r.node.time_start, viewport, plotWidth, scaleMode)
      const x1 = yearToX(r.node.time_end, viewport, plotWidth, scaleMode)
      return [x0, x1]
    })
    const spanLeft = Math.max(tierLabelWidth, Math.min(...xs))
    const spanRight = Math.min(plotWidth, Math.max(...xs))

    headers.push({
      key,
      label,
      sublabel,
      memberCount: rows.length,
      left: spanLeft,
      top: first.y - GROUP_HEADER_HEIGHT - 2,
      width: Math.max(spanRight - spanLeft, 48),
    })
  }

  return headers.sort((a, b) => a.top - b.top)
}

export { GROUP_BLOCK_GAP, GROUP_HEADER_HEIGHT }
