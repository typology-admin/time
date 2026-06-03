import { useCallback, useState } from 'react'
import { segmentParentId } from '../../data/segmentDetails'
import { SNAP_COUNT, ZOOM_SNAPS } from '../../state/lod/zoomSnaps'
import { useSegmentDetails } from '../../state/hooks/useSegmentDetails'
import { useTimelineData } from '../../state/hooks/useTimelineData'
import { useTimelineNavigation } from '../../state/hooks/useTimelineNavigation'
import { useTierExpansion } from '../../state/hooks/useTierExpansion'
import { useTheme } from '../../state/hooks/useTheme'
import type { TimelineNode } from '../../data/types/timeline'
import { TimelineCanvas } from '../canvas/TimelineCanvas'
import { ThemeToggle } from './ThemeToggle'
import { TimelineSearch } from './TimelineSearch'
import { VersionBadge } from './VersionBadge'

export function TimelineShell() {
  const { theme, toggleTheme } = useTheme()
  const {
    zoom,
    setZoomLevel,
    panByPixels,
    zoomAtPointer,
    zoomToTimeRange,
    centerOnYear,
    jumpToNow,
    zoomToDeepTime,
    zoomInCenter,
    zoomOutCenter,
  } = useTimelineNavigation()
  const { expansion, cycleTier } = useTierExpansion()
  const { nodes, loading, error } = useTimelineData(zoom)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [expandedNodeId, setExpandedNodeId] = useState<string | null>(null)
  const { ensureDetails, detailsForParent, resolveParent, loadingParentId } = useSegmentDetails()
  const expandedDetails = detailsForParent(expandedNodeId)

  const handleSelectSegment = useCallback(
    (node: TimelineNode | null) => {
      if (!node) {
        setSelectedNodeId(null)
        setExpandedNodeId(null)
        return
      }
      setSelectedNodeId(node.id)
      const parentKey = segmentParentId(node)
      if (expandedNodeId && expandedNodeId !== parentKey) {
        setExpandedNodeId(null)
      }
    },
    [expandedNodeId],
  )

  const handleExpandSegment = useCallback(
    (node: TimelineNode) => {
      const parentKey = segmentParentId(node)
      const parentNode = resolveParent(node, nodes)
      setSelectedNodeId(node.metadata?.isDetail ? parentKey : node.id)

      if (expandedNodeId === parentKey) {
        setExpandedNodeId(null)
        return
      }

      setExpandedNodeId(parentKey)
      void ensureDetails(parentNode)
    },
    [nodes, expandedNodeId, ensureDetails, resolveParent],
  )

  const statusSuffix = loading
    ? ' · loading'
    : loadingParentId
      ? ' · loading details'
      : error
        ? ` · ${error}`
        : null

  const emptyHint =
    !loading && !error && nodes.length === 0
      ? 'No events in this range — pan or zoom to explore'
      : null

  return (
    <div className="timeline-shell">
      <header className="timeline-chrome">
        <div className="timeline-chrome-top">
          <h1 className="timeline-title">time</h1>
          <div className="timeline-chrome-search">
            <TimelineSearch
              nodes={nodes}
              onJumpToNode={(node: TimelineNode) => {
                setSelectedNodeId(node.id)
                setExpandedNodeId(null)
                zoomToTimeRange(node.time_start, node.time_end)
              }}
            />
          </div>
          <div className="timeline-chrome-actions">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
        </div>
        <div className="timeline-chrome-bar">
          <p className="timeline-meta">
            <span className="timeline-snap-badge">{zoom.snapLabel}</span>
            <span className="timeline-meta-sep" aria-hidden>
              ·
            </span>
            {zoom.scaleMode} · {formatYears(zoom.viewport.timeMin)} —{' '}
            {formatYears(zoom.viewport.timeMax)}
            {statusSuffix}
          </p>
          <label className="timeline-zoom">
            <span className="timeline-zoom-title">Zoom</span>
            <div className="timeline-zoom-track">
              <input
                type="range"
                min={0}
                max={SNAP_COUNT - 1}
                step={1}
                value={zoom.snapIndex}
                onChange={(e) => {
                  const index = Number(e.target.value)
                  setZoomLevel(index / Math.max(1, SNAP_COUNT - 1))
                }}
                title={`Snaps: ${ZOOM_SNAPS.map((s) => s.label).join(' → ')}`}
              />
              <span className="timeline-zoom-labels" aria-hidden>
                {ZOOM_SNAPS.map((s) => (
                  <span key={s.key}>{s.label[0]}</span>
                ))}
              </span>
            </div>
          </label>
        </div>
      </header>
      <div className="timeline-stage">
        <TimelineCanvas
          theme={theme}
          nodes={nodes}
          viewport={zoom.viewport}
          scaleMode={zoom.scaleMode}
          expansion={expansion}
          selectedNodeId={selectedNodeId}
          expandedNodeId={expandedNodeId}
          expandedDetails={expandedDetails}
          emptyHint={emptyHint}
          onCycleTier={cycleTier}
          onPan={panByPixels}
          onZoomAt={zoomAtPointer}
          onSelectSegment={handleSelectSegment}
          onExpandSegment={handleExpandSegment}
          onJumpToNow={jumpToNow}
          onJumpToYear0={() => centerOnYear(0)}
          onZoomOutFull={zoomToDeepTime}
          onZoomIn={zoomInCenter}
          onZoomOut={zoomOutCenter}
        />
      </div>
      <VersionBadge />
    </div>
  )
}

function formatYears(y: number): string {
  if (Math.abs(y) >= 1_000_000) return `${(y / 1_000_000).toFixed(1)}M y`
  if (Math.abs(y) >= 1_000) return `${(y / 1_000).toFixed(0)}k y`
  return `${Math.round(y)} y`
}
