import { useMemo } from 'react'
import type { SegmentDetailEvent } from '../../data/segmentDetails'
import type { TimelineNode, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import { useSegmentThumbnail } from '../../state/hooks/useSegmentThumbnail'
import { yearToX } from '../../state/timeAxis'
import type { TimelineLayout } from '../canvas/tierLayout'

const MAIN_SIZE = 36
const DETAIL_SIZE = 22
const MAX_DETAIL_THUMBS = 8

export interface SegmentThumbnailsProps {
  layout: TimelineLayout
  viewport: ViewportBounds
  scaleMode: TimeScaleMode
  plotWidth: number
  expandedNodeId: string | null
  expandedDetails: SegmentDetailEvent[]
  nodes: TimelineNode[]
}

function detailInitial(title: string): string {
  const t = title.trim()
  if (!t) return '?'
  const word = t.replace(/^[^:]+:\s*/, '').split(/\s+/)[0]
  return (word[0] ?? t[0] ?? '?').toUpperCase()
}

export function SegmentThumbnails({
  layout,
  viewport,
  scaleMode,
  plotWidth,
  expandedNodeId,
  expandedDetails,
  nodes,
}: SegmentThumbnailsProps) {
  const parentNode = useMemo(
    () => (expandedNodeId ? nodes.find((n) => n.id === expandedNodeId) : null),
    [nodes, expandedNodeId],
  )
  const parentRow = useMemo(
    () => layout.rows.find((r) => r.node.id === expandedNodeId && !r.isDetail) ?? null,
    [layout.rows, expandedNodeId],
  )
  const imageUrl = useSegmentThumbnail(parentNode?.wikidata_id ?? null)

  const placement = useMemo(() => {
    if (!parentRow || plotWidth <= 0) return null

    const x0 = yearToX(parentRow.node.time_start, viewport, plotWidth, scaleMode)
    const x1 = yearToX(parentRow.node.time_end, viewport, plotWidth, scaleMode)
    const barW = Math.max(x1 - x0, parentRow.barHeight)
    const centerY = parentRow.y + parentRow.barHeight / 2
    const mainLeft = x0 + MAIN_SIZE / 2 + 4

    const details = expandedDetails.slice(0, MAX_DETAIL_THUMBS)
    const detailPlacements =
      details.length === 0
        ? []
        : details.map((detail, i) => {
            const t =
              details.length === 1
                ? 0.5
                : i / Math.max(details.length - 1, 1)
            const detailX = x0 + 8 + t * Math.max(barW - 16, parentRow.barHeight)
            const angle = Math.PI * (0.15 + t * 0.7)
            const ringR = parentRow.barHeight * 0.55 + DETAIL_SIZE
            return {
              key: detail.id,
              title: detail.title,
              left: detailX + Math.cos(angle) * ringR * 0.35 - DETAIL_SIZE / 2,
              top: centerY - DETAIL_SIZE / 2 - Math.sin(angle) * ringR * 0.5,
              initial: detailInitial(detail.title),
            }
          })

    return {
      mainLeft,
      centerY: centerY - MAIN_SIZE / 2,
      detailPlacements,
    }
  }, [parentRow, plotWidth, viewport, scaleMode, expandedDetails])

  if (!expandedNodeId || !parentRow || !placement) return null

  return (
    <div className="segment-thumbnails" aria-hidden>
      <div
        className="segment-thumb segment-thumb--main"
        style={{
          left: placement.mainLeft,
          top: placement.centerY,
          width: MAIN_SIZE,
          height: MAIN_SIZE,
        }}
        title={parentNode?.title}
      >
        {imageUrl ? (
          <img src={imageUrl} alt="" decoding="async" loading="lazy" />
        ) : (
          <span className="segment-thumb-fallback">
            {detailInitial(parentNode?.title ?? '?')}
          </span>
        )}
      </div>
      {placement.detailPlacements.map((d) => (
        <div
          key={d.key}
          className="segment-thumb segment-thumb--detail"
          style={{
            left: d.left,
            top: d.top,
            width: DETAIL_SIZE,
            height: DETAIL_SIZE,
          }}
          title={d.title}
        >
          <span className="segment-thumb-fallback">{d.initial}</span>
        </div>
      ))}
    </div>
  )
}
