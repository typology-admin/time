import { useMemo } from 'react'
import type { TimelineNode, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import { expandedGroupBounds } from '../../state/segmentAgeAxis'
import { useSegmentThumbnail } from '../../state/hooks/useSegmentThumbnail'
import type { TimelineLayout } from '../canvas/tierLayout'
import { expandedParentChrome, PARENT_THUMB_SIZE } from './detailClusterLayout'

export interface SegmentThumbnailsProps {
  layout: TimelineLayout
  viewport: ViewportBounds
  scaleMode: TimeScaleMode
  plotWidth: number
  tierLabelWidth: number
  expandedNodeId: string | null
  nodes: TimelineNode[]
}

export function SegmentThumbnails({
  layout,
  viewport,
  scaleMode,
  plotWidth,
  tierLabelWidth,
  expandedNodeId,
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
  const imageUrl = useSegmentThumbnail(parentNode?.wikidata_id ?? null, parentNode?.title)

  const placement = useMemo(() => {
    if (!parentRow || plotWidth <= 0) return null

    const bounds = expandedGroupBounds(
      layout.rows,
      expandedNodeId,
      viewport,
      plotWidth,
      scaleMode,
      layout.highlightRevealHeight ?? 0,
    )
    const chrome = expandedParentChrome(
      parentRow,
      viewport,
      plotWidth,
      scaleMode,
      tierLabelWidth,
      bounds,
    )
    return { left: chrome.thumbLeft, top: chrome.thumbTop }
  }, [parentRow, layout.rows, layout.highlightRevealHeight, expandedNodeId, plotWidth, viewport, scaleMode, tierLabelWidth])

  if (!expandedNodeId || !parentRow || !placement) return null

  return (
    <div className="segment-thumbnails" aria-hidden>
      <div
        className="segment-thumb segment-thumb--main"
        style={{
          left: placement.left,
          top: placement.top,
          width: PARENT_THUMB_SIZE,
          height: PARENT_THUMB_SIZE,
        }}
        title={parentNode?.title ?? undefined}
      >
        {imageUrl ? (
          <img src={imageUrl} alt="" decoding="async" loading="lazy" />
        ) : (
          <span className="segment-thumb-fallback segment-thumb-fallback--main">
            {(parentNode?.title?.[0] ?? '?').toUpperCase()}
          </span>
        )}
      </div>
    </div>
  )
}
