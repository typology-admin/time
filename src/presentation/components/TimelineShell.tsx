import { useCallback, useMemo, useState } from 'react'
import { fetchWikipediaArticleUrl } from '../../data/fetchWikidataMedia'
import { segmentParentId } from '../../data/segmentDetails'
import { useSegmentDetails } from '../../state/hooks/useSegmentDetails'
import { useTimelineData } from '../../state/hooks/useTimelineData'
import { useTimelineNavigation } from '../../state/hooks/useTimelineNavigation'
import { useTierExpansion } from '../../state/hooks/useTierExpansion'
import { useTierFilters } from '../../state/hooks/useTierFilters'
import { useTierSidebar } from '../../state/hooks/useTierSidebar'
import { filterTimelineNodes } from '../../state/tierFilters'
import { useTheme } from '../../state/hooks/useTheme'
import type { TimeWindow } from '../../data/types/timeWindow'
import type { TimelineNode } from '../../data/types/timeline'
import { TimelineCanvas } from '../canvas/TimelineCanvas'
import { TimelineAboutModal } from './TimelineAboutModal'
import { TimelineNavDock } from './TimelineNavDock'
import { ThemeToggle } from './ThemeToggle'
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
  const { sidebarCollapsed, toggleSidebar } = useTierSidebar()
  const { filters, toggleFilter, resetTierFilters } = useTierFilters()
  const { nodes: rawNodes, loading, error } = useTimelineData(zoom)
  const nodes = useMemo(() => filterTimelineNodes(rawNodes, filters), [rawNodes, filters])
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [expandedNodeId, setExpandedNodeId] = useState<string | null>(null)
  const [timeWindow, setTimeWindow] = useState<TimeWindow | null>(null)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [wikipediaOfferParentId, setWikipediaOfferParentId] = useState<string | null>(null)
  const [wikipediaUrl, setWikipediaUrl] = useState<string | null>(null)

  const applyTimeWindow = useCallback((window: TimeWindow) => {
    setTimeWindow(window)
  }, [])

  const clearTimeWindow = useCallback(() => {
    setTimeWindow(null)
  }, [])
  const { ensureDetails, detailsForParent, resolveParent, loadingParentId } = useSegmentDetails()
  const expandedDetails = detailsForParent(expandedNodeId)

  const handleSelectSegment = useCallback(
    (node: TimelineNode | null) => {
      if (!node) {
        setSelectedNodeId(null)
        setExpandedNodeId(null)
        setWikipediaOfferParentId(null)
        setWikipediaUrl(null)
        return
      }
      setSelectedNodeId(node.id)
      const parentKey = segmentParentId(node)
      if (expandedNodeId && expandedNodeId !== parentKey) {
        setExpandedNodeId(null)
        setWikipediaOfferParentId(null)
        setWikipediaUrl(null)
      }
    },
    [expandedNodeId],
  )

  const handleExpandSegment = useCallback(
    (node: TimelineNode) => {
      const parentKey = segmentParentId(node)
      const parentNode = resolveParent(node, nodes)
      setSelectedNodeId(node.metadata?.isDetail ? parentKey : node.id)

      setWikipediaOfferParentId(null)
      setWikipediaUrl(null)
      setExpandedNodeId(parentKey)
      void ensureDetails(parentNode)
    },
    [nodes, ensureDetails, resolveParent],
  )

  const handleRequestWikipediaLink = useCallback(
    (node: TimelineNode) => {
      const parentKey = segmentParentId(node)
      const parentNode = resolveParent(node, nodes)
      if (expandedNodeId !== parentKey) return
      const qid = parentNode.wikidata_id
      if (!qid || !/^Q\d/i.test(qid)) return
      setWikipediaOfferParentId(parentKey)
      setWikipediaUrl(null)
      void fetchWikipediaArticleUrl(qid).then((url) => {
        setWikipediaUrl(url)
      })
    },
    [nodes, expandedNodeId, resolveParent],
  )

  const dismissWikipediaOffer = useCallback(() => {
    setWikipediaOfferParentId(null)
    setWikipediaUrl(null)
  }, [])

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
          <div className="timeline-chrome-actions">
            <button
              type="button"
              className="timeline-chrome-btn"
              onClick={() => setAboutOpen(true)}
            >
              About
            </button>
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <VersionBadge inline />
          </div>
        </div>
      </header>
      <div className="timeline-stage">
        <TimelineCanvas
          theme={theme}
          nodes={nodes}
          viewport={zoom.viewport}
          scaleMode={zoom.scaleMode}
          expansion={expansion}
          sidebarCollapsed={sidebarCollapsed}
          tierFilters={filters}
          onToggleSidebar={toggleSidebar}
          onToggleTierFilter={toggleFilter}
          onResetTierFilters={resetTierFilters}
          selectedNodeId={selectedNodeId}
          expandedNodeId={expandedNodeId}
          expandedDetails={expandedDetails}
          timeWindow={timeWindow}
          emptyHint={emptyHint}
          onCycleTier={cycleTier}
          onPan={panByPixels}
          onZoomAt={zoomAtPointer}
          onSelectSegment={handleSelectSegment}
          onExpandSegment={handleExpandSegment}
          onRequestWikipediaLink={handleRequestWikipediaLink}
          wikipediaOfferParentId={wikipediaOfferParentId}
          wikipediaUrl={wikipediaUrl}
          onDismissWikipediaOffer={dismissWikipediaOffer}
        />
      </div>
      <TimelineAboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <TimelineNavDock
        nodes={rawNodes}
        zoom={zoom}
        statusSuffix={statusSuffix}
        onZoomLevel={setZoomLevel}
        onJumpToNode={(node: TimelineNode) => {
          setSelectedNodeId(node.id)
          setExpandedNodeId(null)
          zoomToTimeRange(node.time_start, node.time_end)
        }}
        onJumpToNow={jumpToNow}
        onJumpToYear0={() => centerOnYear(0)}
        onZoomOutFull={zoomToDeepTime}
        onZoomIn={zoomInCenter}
        onZoomOut={zoomOutCenter}
        timeWindow={timeWindow}
        onApplyTimeWindow={applyTimeWindow}
        onClearTimeWindow={clearTimeWindow}
      />
    </div>
  )
}
