import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchWikipediaArticleUrl } from '../../data/fetchWikidataMedia'
import { segmentParentId } from '../../data/segmentDetails'
import { useSegmentDetails } from '../../state/hooks/useSegmentDetails'
import { useTimelineData } from '../../state/hooks/useTimelineData'
import { useTimelineNavigation } from '../../state/hooks/useTimelineNavigation'
import { useTierExpansion } from '../../state/hooks/useTierExpansion'
import { useTierFilters } from '../../state/hooks/useTierFilters'
import { useTierSidebar } from '../../state/hooks/useTierSidebar'
import { filterTimelineNodes } from '../../state/tierFilters'
import { usePersonalSegment } from '../../state/hooks/usePersonalSegment'
import { useSegmentAnnotationsVisible } from '../../state/hooks/useSegmentAnnotationsVisible'
import { timeframeVisibleInViewport } from '../../state/personalSegment'
import { useTheme } from '../../state/hooks/useTheme'
import { buildAppShareUrl, serializeAppHash } from '../../state/viewportHash'
import type { PersonalSegment } from '../../data/types/personalSegment'
import type { TimeWindow } from '../../data/types/timeWindow'
import type { TimelineNode } from '../../data/types/timeline'
import { TimelineCanvas } from '../canvas/TimelineCanvas'
import { TimelineAboutModal } from './TimelineAboutModal'
import { TimelineNavDock } from './TimelineNavDock'
import { ThemeToggle } from './ThemeToggle'
import { VersionBadge } from './VersionBadge'
import { WikipediaConfirmModal } from './WikipediaConfirmModal'

interface WikipediaConfirmState {
  title: string
  qid: string
}

export function TimelineShell() {
  const { theme, toggleTheme } = useTheme()
  const {
    zoom,
    setZoomLevel,
    panByPixels,
    zoomAtPointer,
    pinchZoomAt,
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
  const { personalSegment, applyPersonalSegment, clearPersonalSegment } = usePersonalSegment()
  const { annotationsVisible, toggleAnnotationsVisible } = useSegmentAnnotationsVisible()
  const [aboutOpen, setAboutOpen] = useState(false)
  const [wikipediaConfirm, setWikipediaConfirm] = useState<WikipediaConfirmState | null>(null)
  const [wikipediaOpening, setWikipediaOpening] = useState(false)

  const applyTimeWindow = useCallback((window: TimeWindow) => {
    setTimeWindow(window)
  }, [])

  const clearTimeWindow = useCallback(() => {
    setTimeWindow(null)
  }, [])

  const zoomToPersonalSegment = useCallback(
    (segment: PersonalSegment) => {
      const pad = Math.max(8, (segment.endYear - segment.birthYear) * 0.12)
      zoomToTimeRange(segment.birthYear - pad, segment.endYear + pad)
    },
    [zoomToTimeRange],
  )

  const handleApplyPersonalSegment = useCallback(
    (segment: PersonalSegment) => {
      applyPersonalSegment(segment)
      if (segment.enabled === false) return
      if (
        !timeframeVisibleInViewport(
          segment,
          zoom.viewport,
          zoom.scaleMode,
          typeof window !== 'undefined' ? window.innerWidth : 1024,
        )
      ) {
        zoomToPersonalSegment(segment)
      }
    },
    [applyPersonalSegment, zoom.viewport, zoom.scaleMode, zoomToPersonalSegment],
  )

  const sharePersonalSegment = useCallback(
    async (segment: PersonalSegment) => {
      const url = buildAppShareUrl(zoom.level, zoom.viewport, segment)
      try {
        await navigator.clipboard.writeText(url)
      } catch {
        window.prompt('Copy this link:', url)
      }
    },
    [zoom.level, zoom.viewport],
  )

  const hashReady = useRef(false)
  useEffect(() => {
    if (!hashReady.current) {
      hashReady.current = true
      return
    }
    const next = serializeAppHash(zoom.level, zoom.viewport, personalSegment)
    if (window.location.hash !== next) {
      window.history.replaceState(null, '', next)
    }
  }, [zoom.level, zoom.viewport, personalSegment])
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
      setExpandedNodeId(parentKey)
      void ensureDetails(parentNode)
    },
    [nodes, ensureDetails, resolveParent],
  )

  const handleRequestWikipediaConfirm = useCallback(
    (node: TimelineNode) => {
      const parentKey = segmentParentId(node)
      const parentNode = resolveParent(node, nodes)
      if (expandedNodeId !== parentKey) return
      const qid = parentNode.wikidata_id
      if (!qid || !/^Q\d/i.test(qid)) return
      setWikipediaConfirm({ title: parentNode.title, qid })
    },
    [nodes, expandedNodeId, resolveParent],
  )

  const cancelWikipediaConfirm = useCallback(() => {
    if (!wikipediaOpening) setWikipediaConfirm(null)
  }, [wikipediaOpening])

  const confirmWikipediaOpen = useCallback(async () => {
    if (!wikipediaConfirm) return
    setWikipediaOpening(true)
    try {
      const url = await fetchWikipediaArticleUrl(wikipediaConfirm.qid, {
        expectedTitle: wikipediaConfirm.title,
      })
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer')
      }
    } finally {
      setWikipediaOpening(false)
      setWikipediaConfirm(null)
    }
  }, [wikipediaConfirm])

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
          personalSegment={personalSegment}
          emptyHint={emptyHint}
          onCycleTier={cycleTier}
          onPan={panByPixels}
          onZoomAt={zoomAtPointer}
          onPinchZoomAt={pinchZoomAt}
          onSelectSegment={handleSelectSegment}
          onExpandSegment={handleExpandSegment}
          onRequestWikipediaConfirm={handleRequestWikipediaConfirm}
          annotationsVisible={annotationsVisible}
        />
      </div>
      <TimelineAboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <WikipediaConfirmModal
        open={wikipediaConfirm !== null}
        title={wikipediaConfirm?.title ?? ''}
        loading={wikipediaOpening}
        onConfirm={() => void confirmWikipediaOpen()}
        onCancel={cancelWikipediaConfirm}
      />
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
        personalSegment={personalSegment}
        onApplyPersonalSegment={handleApplyPersonalSegment}
        onClearPersonalSegment={clearPersonalSegment}
        onZoomToPersonalSegment={zoomToPersonalSegment}
        onSharePersonalSegment={sharePersonalSegment}
        annotationsVisible={annotationsVisible}
        onToggleAnnotationsVisible={toggleAnnotationsVisible}
      />
    </div>
  )
}
