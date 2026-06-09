import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchWikipediaArticleUrl } from '../../data/fetchWikidataMedia'
import { mergeCollectionNodes, resolveCollectionGroupMode, tiersNeededForCollection } from '../../data/collectionExpansion'
import { lodTiersForTheme, timeRangeForTheme } from '../../data/segmentThemes'
import { segmentParentId } from '../../data/segmentDetails'
import { useSegmentDetails } from '../../state/hooks/useSegmentDetails'
import { useSegmentCollection } from '../../state/hooks/useSegmentCollection'
import { useLodBands } from '../../state/hooks/useLodBands'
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
import { useAuth } from '../../state/hooks/useAuth'
import { AuthLoginModal } from './AuthLoginModal'
import { TimelineAboutModal } from './TimelineAboutModal'
import { TimelineNavDock } from './TimelineNavDock'
import { TimelineMinimap } from './TimelineMinimap'
import { ThemeToggle } from './ThemeToggle'
import { VersionBadge } from './VersionBadge'
import { WikipediaConfirmModal } from './WikipediaConfirmModal'

interface WikipediaConfirmState {
  title: string
  qid: string | null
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
  const { displayTiers, labelMap, bands, revealBand, revealBands, reload: reloadLodBands } = useLodBands()
  const { expansion, cycleTier } = useTierExpansion(displayTiers)
  const { sidebarCollapsed, toggleSidebar } = useTierSidebar()
  const { filters, toggleFilter, resetTierFilters } = useTierFilters()
  const auth = useAuth()
  const [meshRefreshKey, setMeshRefreshKey] = useState(0)
  const {
    collectionSourceId,
    loadingSourceId,
    loadingThemeId,
    ensureCollection,
    clearCollection,
    ensureThemeCollections,
    clearThemeCollections,
    activeCollectionNodes,
    themeCollectionNodes,
    themeAnchorIds,
    activeCollectionTiers,
    themeCollectionTiers,
  } = useSegmentCollection()

  const fetchLodTiers = useMemo(() => {
    const tiers = new Set(displayTiers)
    for (const tier of activeCollectionTiers) tiers.add(tier)
    for (const tier of themeCollectionTiers) tiers.add(tier)
    return [...tiers]
  }, [displayTiers, activeCollectionTiers, themeCollectionTiers])

  const { nodes: rawNodes, loading, error } = useTimelineData(
    zoom,
    auth.user?.id ?? null,
    meshRefreshKey,
    fetchLodTiers,
  )

  const rawWithCollection = useMemo(
    () =>
      mergeCollectionNodes(
        mergeCollectionNodes(rawNodes, activeCollectionNodes),
        themeCollectionNodes,
      ),
    [rawNodes, activeCollectionNodes, themeCollectionNodes],
  )

  const nodes = useMemo(() => filterTimelineNodes(rawWithCollection, filters), [rawWithCollection, filters])
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [expandedNodeId, setExpandedNodeId] = useState<string | null>(null)
  const [subSegmentRevealKey, setSubSegmentRevealKey] = useState(0)
  const [activeThemeId, setActiveThemeId] = useState<string | null>(null)
  const [authOpen, setAuthOpen] = useState(false)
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

  const handleSelectTheme = useCallback(
    (themeId: string | null) => {
      setActiveThemeId(themeId)
      clearCollection()
      if (!themeId) {
        clearThemeCollections()
        return
      }
      const tiers = lodTiersForTheme(themeId)
      revealBands(tiers)
      void ensureThemeCollections(themeId, zoom.viewport).then((result) => {
        const allTiers = new Set([...tiers, ...result.tiers])
        revealBands([...allTiers])
      })
      const range = timeRangeForTheme(themeId)
      if (!range) return
      const span = range.end - range.start
      const pad = Math.max(5, span * 0.08)
      zoomToTimeRange(range.start - pad, range.end + pad)
    },
    [zoomToTimeRange, zoom.viewport, revealBands, clearCollection, clearThemeCollections, ensureThemeCollections],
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
  const selectedNode = useMemo(
    () => (selectedNodeId ? nodes.find((n) => n.id === selectedNodeId) ?? null : null),
    [nodes, selectedNodeId],
  )
  const bumpMesh = useCallback(() => setMeshRefreshKey((k) => k + 1), [])

  const handleSelectSegment = useCallback(
    (node: TimelineNode | null) => {
      if (!node) {
        setSelectedNodeId(null)
        clearCollection()
        return
      }

      const parentKey = segmentParentId(node)
      const isDetailChild = node.metadata?.isDetail === true
      const isDetailOfExpanded = isDetailChild && expandedNodeId === parentKey

      if (expandedNodeId && !isDetailChild && node.id === expandedNodeId) {
        setSelectedNodeId(node.id)
        return
      }

      setSelectedNodeId(node.id)
      if (isDetailOfExpanded) {
        setSubSegmentRevealKey((k) => k + 1)
        return
      }

      if (expandedNodeId && !isDetailChild && node.id !== expandedNodeId) {
        setExpandedNodeId(null)
        clearCollection()
      }
    },
    [expandedNodeId, clearCollection],
  )

  const handleExpandSegment = useCallback(
    (node: TimelineNode) => {
      const parentKey = segmentParentId(node)
      const parentNode = resolveParent(node, nodes)
      if (expandedNodeId === parentKey && !node.metadata?.isDetail) {
        setExpandedNodeId(null)
        setSelectedNodeId(parentKey)
        return
      }
      setSelectedNodeId(node.metadata?.isDetail ? parentKey : node.id)
      setExpandedNodeId(parentKey)
      void ensureDetails(parentNode)
    },
    [nodes, ensureDetails, resolveParent, expandedNodeId],
  )

  const handleExpandCollection = useCallback(
    (node: TimelineNode) => {
      const parentKey = segmentParentId(node)
      const parentNode = resolveParent(node, rawWithCollection)
      setSelectedNodeId(parentKey)
      void ensureCollection(
        parentNode,
        zoom.viewport,
        resolveCollectionGroupMode(parentNode),
      ).then((result) => {
        revealBands(tiersNeededForCollection(result.nodes))
      })
    },
    [rawWithCollection, ensureCollection, zoom.viewport, revealBands, resolveParent],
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

  const handleRequestDetailWikipedia = useCallback(
    (title: string, wikidataId: string | null, fallbackQid?: string | null) => {
      const qid =
        wikidataId && /^Q\d/i.test(wikidataId)
          ? wikidataId
          : fallbackQid && /^Q\d/i.test(fallbackQid)
            ? fallbackQid
            : null
      setWikipediaConfirm({ title, qid })
    },
    [],
  )

  const cancelWikipediaConfirm = useCallback(() => {
    if (!wikipediaOpening) setWikipediaConfirm(null)
  }, [wikipediaOpening])

  const handleZoomToSegment = useCallback(
    (node: TimelineNode) => {
      const parentKey = segmentParentId(node)
      const target =
        node.metadata?.isDetail === true
          ? rawNodes.find((n) => n.id === parentKey) ?? node
          : node
      const span = target.time_end - target.time_start
      const pad = Math.max(2, span * 0.15)
      if (span < 0.5) {
        zoomToTimeRange(target.time_start - 10, target.time_end + 10)
      } else {
        zoomToTimeRange(target.time_start - pad, target.time_end + pad)
      }
      setSelectedNodeId(target.id)
    },
    [rawNodes, zoomToTimeRange],
  )

  const confirmWikipediaOpen = useCallback(async () => {
    if (!wikipediaConfirm) return
    setWikipediaOpening(true)
    try {
      let url: string | null = null
      if (wikipediaConfirm.qid) {
        url = await fetchWikipediaArticleUrl(wikipediaConfirm.qid, {
          expectedTitle: wikipediaConfirm.title,
        })
      } else {
        url = `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(wikipediaConfirm.title)}`
      }
      if (url) window.open(url, '_blank', 'noopener,noreferrer')
    } finally {
      setWikipediaOpening(false)
      setWikipediaConfirm(null)
    }
  }, [wikipediaConfirm])

  const statusSuffix = loading
    ? ' · loading'
    : loadingParentId
      ? ' · loading details'
      : loadingSourceId
        ? ' · loading related'
        : loadingThemeId
          ? ' · loading theme'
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
              onClick={() => setAuthOpen(true)}
            >
              {auth.profile ? auth.profile.displayName ?? 'Account' : 'Sign in'}
            </button>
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
          activeThemeId={activeThemeId}
          timeWindow={timeWindow}
          personalSegment={personalSegment}
          emptyHint={emptyHint}
          onCycleTier={cycleTier}
          onPan={panByPixels}
          onZoomAt={zoomAtPointer}
          onPinchZoomAt={pinchZoomAt}
          onSelectSegment={handleSelectSegment}
          onExpandSegment={handleExpandSegment}
          collectionSourceId={collectionSourceId}
          themeAnchorIds={themeAnchorIds}
          onExpandCollection={handleExpandCollection}
          displayTiers={displayTiers}
          tierLabelMap={labelMap}
          lodBands={bands}
          onRevealLodBand={revealBand}
          onRequestWikipediaConfirm={handleRequestWikipediaConfirm}
          onRequestDetailWikipedia={handleRequestDetailWikipedia}
          onZoomToSegment={handleZoomToSegment}
          subSegmentRevealKey={subSegmentRevealKey}
          annotationsVisible={annotationsVisible}
        />
      </div>
      <AuthLoginModal
        open={authOpen}
        profile={auth.profile}
        onClose={() => setAuthOpen(false)}
        onSignIn={auth.signInWithPassword}
        onSignUp={auth.signUpWithPassword}
        onSignOut={auth.signOut}
      />
      <TimelineAboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <WikipediaConfirmModal
        open={wikipediaConfirm !== null}
        title={wikipediaConfirm?.title ?? ''}
        loading={wikipediaOpening}
        onConfirm={() => void confirmWikipediaOpen()}
        onCancel={cancelWikipediaConfirm}
      />
      <TimelineMinimap
        nodes={rawWithCollection}
        viewport={zoom.viewport}
        onPanTo={centerOnYear}
      />
      <TimelineNavDock
        nodes={rawWithCollection}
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
        activeThemeId={activeThemeId}
        onSelectTheme={handleSelectTheme}
        auth={auth}
        selectedNode={selectedNode}
        onLodBandsChanged={() => void reloadLodBands()}
        onMeshRefresh={bumpMesh}
        lodBands={bands}
        displayTiers={displayTiers}
        onRevealLodBand={revealBand}
      />
    </div>
  )
}
