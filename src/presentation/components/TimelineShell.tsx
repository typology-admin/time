import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchWikidataImageUrl, loadImageForCanvas } from '../../data/fetchWikidataMedia'
import { mergeCollectionNodes, resolveCollectionGroupMode, tiersNeededForCollection } from '../../data/collectionExpansion'
import { lodTiersForTheme, timeRangeForTheme } from '../../data/segmentThemes'
import { segmentParentId } from '../../data/segmentDetails'
import { useSegmentDetails } from '../../state/hooks/useSegmentDetails'
import { useSegmentCollection } from '../../state/hooks/useSegmentCollection'
import { useLodBands } from '../../state/hooks/useLodBands'
import { useTimelineData } from '../../state/hooks/useTimelineData'
import { useTimelineNavigation } from '../../state/hooks/useTimelineNavigation'
import { useTierExpansion } from '../../state/hooks/useTierExpansion'
import { useTierRowLayout } from '../../state/hooks/useTierRowLayout'
import { useTierAccentColors } from '../../state/hooks/useTierAccentColors'
import { useTierFilters } from '../../state/hooks/useTierFilters'
import { useTierSidebar } from '../../state/hooks/useTierSidebar'
import { applyEffectiveNodeTimes, nodeOverlapsViewport } from '../../state/effectiveNodeTime'
import { isSubYearSnap } from '../../state/lod/zoomSnaps'
import { filterTimelineNodesWithPinned } from '../../state/tierFilters'
import { usePersonalSegment } from '../../state/hooks/usePersonalSegment'
import { useSegmentAnnotationsVisible } from '../../state/hooks/useSegmentAnnotationsVisible'
import { timeframeVisibleInViewport } from '../../state/personalSegment'
import { useTheme } from '../../state/hooks/useTheme'
import { useCompactUi } from '../../state/hooks/useCompactUi'
import { useLocale } from '../../state/hooks/useLocale'
import { normalizeWikidataQid } from '../../data/wikidataId'
import { formatTimeRange } from '../../state/formatYear'
import { buildAppShareUrl, parseAppHash, serializeAppHash } from '../../state/viewportHash'
import type { PersonalSegment } from '../../data/types/personalSegment'
import type { TimeWindow } from '../../data/types/timeWindow'
import type { TimelineNode } from '../../data/types/timeline'
import { TimelineCanvas } from '../canvas/TimelineCanvas'
import { useAuth } from '../../state/hooks/useAuth'
import { TimelineNavDock } from './TimelineNavDock'
import { TimelineMinimap } from './TimelineMinimap'
import { ThemeToggle } from './ThemeToggle'
import { LanguageSelect } from './LanguageSelect'
import { VersionBadge } from './VersionBadge'
import { ChromeMoreMenu } from './ChromeMoreMenu'
import { SegmentInspectorSheet } from './SegmentInspectorSheet'

const AuthLoginModal = lazy(() =>
  import('./AuthLoginModal').then((m) => ({ default: m.AuthLoginModal })),
)
const TimelineAboutModal = lazy(() =>
  import('./TimelineAboutModal').then((m) => ({ default: m.TimelineAboutModal })),
)
const WikipediaConfirmModal = lazy(() =>
  import('./WikipediaConfirmModal').then((m) => ({ default: m.WikipediaConfirmModal })),
)
const SocialStoryModal = lazy(() =>
  import('./SocialStoryModal').then((m) => ({ default: m.SocialStoryModal })),
)
const ChroniclesModal = lazy(() =>
  import('./ChroniclesModal').then((m) => ({ default: m.ChroniclesModal })),
)
import { type SegmentOverviewBrief } from './SegmentOverviewBriefs'
import {
  buildSocialStoryIdea,
  buildSocialStoryIdeaForPair,
  socialStoryCandidatesFor,
} from './socialStoryIdea'
import { findChronicleMomentById, type ChronicleMoment } from '../../data/chronicleMoments'
import { useChronicleIdea } from '../../state/hooks/useChronicleIdea'
import type { ChronicleOffset } from './chronicleIdea'
import { exportChronicleInstagramImage } from './chronicleExport'

interface WikipediaConfirmState {
  title: string
  qid: string | null
  timeStart?: number
  timeEnd?: number
}

interface SocialStoryHashState {
  primaryId: string
  companionId: string
  open: boolean
}

interface ChronicleHashState {
  yearsAgo: ChronicleOffset
  open: boolean
  momentId?: string | null
}

export function TimelineShell() {
  const { theme, toggleTheme } = useTheme()
  const { locale, setLocale, t } = useLocale()
  const compactUi = useCompactUi()
  const {
    zoom,
    setZoomLevel,
    panByPixels,
    startPanInertia,
    cancelPanInertia,
    zoomAtPointer,
    pinchZoomAt,
    zoomToTimeRange,
    centerOnYear,
    jumpToNow,
    zoomToDeepTime,
    zoomInCenter,
    zoomOutCenter,
  } = useTimelineNavigation()
  const { displayTiers, labelMap, bands, revealBand, revealBands, reload: reloadLodBands } = useLodBands(zoom.level)
  const { expansion, cycleTier, soloTier, revealTier } = useTierExpansion(displayTiers)
  const { rowLayoutMode, setRowLayout } = useTierRowLayout()
  const { tierAccentHues, setTierAccentHue, resetTierAccentHue } = useTierAccentColors()
  const { sidebarCollapsed, toggleSidebar } = useTierSidebar()
  const [compactRailOpen, setCompactRailOpen] = useState(false)
  const railCollapsed = compactUi ? !compactRailOpen : sidebarCollapsed
  const handleToggleSidebar = compactUi
    ? () => setCompactRailOpen((open) => !open)
    : toggleSidebar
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
    locale,
  )

  const [temporaryNodes, setTemporaryNodes] = useState<TimelineNode[]>([])
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [focusSegmentId, setFocusSegmentId] = useState<string | null>(null)

  const handleAddTemporaryNode = useCallback((node: TimelineNode) => {
    setTemporaryNodes((prev) => {
      if (prev.some((n) => n.id === node.id)) return prev
      return [...prev, node]
    })
  }, [])

  const rawWithCollection = useMemo(
    () =>
      applyEffectiveNodeTimes(
        mergeCollectionNodes(
          mergeCollectionNodes(
            mergeCollectionNodes(rawNodes, activeCollectionNodes),
            themeCollectionNodes,
          ),
          temporaryNodes,
        ),
      ).filter((node) => nodeOverlapsViewport(node, zoom.viewport)),
    [rawNodes, activeCollectionNodes, themeCollectionNodes, temporaryNodes, zoom.viewport],
  )

  const nodes = useMemo(
    () => filterTimelineNodesWithPinned(rawWithCollection, filters, selectedNodeId ? [selectedNodeId] : []),
    [rawWithCollection, filters, selectedNodeId],
  )
  const [expandedNodeId, setExpandedNodeId] = useState<string | null>(null)
  const [subSegmentRevealKey, setSubSegmentRevealKey] = useState(0)
  const [activeThemeId, setActiveThemeId] = useState<string | null>(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [timeWindow, setTimeWindow] = useState<TimeWindow | null>(null)
  const { personalSegment, applyPersonalSegment, clearPersonalSegment } = usePersonalSegment()
  const { annotationsVisible, toggleAnnotationsVisible } = useSegmentAnnotationsVisible()
  const [aboutOpen, setAboutOpen] = useState(false)
  const [wikipediaConfirm, setWikipediaConfirm] = useState<WikipediaConfirmState | null>(null)
  const [overviewBriefs, setOverviewBriefs] = useState<SegmentOverviewBrief[]>([])
  const [socialStoryOpen, setSocialStoryOpen] = useState(false)
  const [socialStoryCompanionId, setSocialStoryCompanionId] = useState<string | null>(null)
  const [socialStoryHeadline, setSocialStoryHeadline] = useState('')
  const [socialStoryHash, setSocialStoryHash] = useState<SocialStoryHashState | null>(() => {
    if (typeof window === 'undefined') return null
    return parseAppHash(window.location.hash).story ?? null
  })
  const [chroniclesOpen, setChroniclesOpen] = useState(false)
  const [chronicleOffset, setChronicleOffset] = useState<ChronicleOffset>(() => {
    if (typeof window === 'undefined') return 1
    return parseAppHash(window.location.hash).chronicle?.yearsAgo ?? 1
  })
  const [chronicleHash, setChronicleHash] = useState<ChronicleHashState | null>(() => {
    if (typeof window === 'undefined') return null
    const fromHash = parseAppHash(window.location.hash).chronicle
    return fromHash ? { yearsAgo: fromHash.yearsAgo, open: fromHash.open, momentId: fromHash.momentId } : null
  })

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
    const next = serializeAppHash(
      zoom.level,
      zoom.viewport,
      personalSegment,
      socialStoryHash,
      chronicleHash,
    )
    if (window.location.hash !== next) {
      window.history.replaceState(null, '', next)
    }
  }, [zoom.level, zoom.viewport, personalSegment, socialStoryHash, chronicleHash])
  const { ensureDetails, detailsForParent, resolveParent, loadingParentId } = useSegmentDetails()
  const expandedDetails = detailsForParent(expandedNodeId)
  const selectedNode = useMemo(
    () => (selectedNodeId ? rawWithCollection.find((n) => n.id === selectedNodeId) ?? null : null),
    [rawWithCollection, selectedNodeId],
  )
  const inspectorNode = useMemo(() => {
    if (selectedNode) {
      return selectedNode.metadata?.isDetail === true
        ? resolveParent(selectedNode, rawWithCollection)
        : selectedNode
    }
    if (expandedNodeId) {
      return rawWithCollection.find((n) => n.id === expandedNodeId) ?? null
    }
    return null
  }, [selectedNode, expandedNodeId, rawWithCollection, resolveParent])
  const inspectorDetails = detailsForParent(inspectorNode?.id ?? null)
  const socialStoryCompanionOptions = useMemo(
    () => socialStoryCandidatesFor(selectedNode, nodes),
    [selectedNode, nodes],
  )
  const socialStoryBaseIdea = useMemo(() => {
    if (socialStoryHash) {
      const primary = nodes.find((n) => n.id === socialStoryHash.primaryId) ?? null
      const companion = nodes.find((n) => n.id === socialStoryHash.companionId) ?? null
      const idea = buildSocialStoryIdeaForPair(primary, companion)
      if (idea) return idea
    }
    return buildSocialStoryIdea(selectedNode, nodes)
  }, [selectedNode, nodes, socialStoryHash])
  const socialStoryIdea = useMemo(() => {
    const primary = socialStoryBaseIdea?.primary ?? selectedNode
    if (!primary) return null
    const companion =
      socialStoryCompanionId === null
        ? null
        : socialStoryCompanionOptions.find((node) => node.id === socialStoryCompanionId) ??
          socialStoryBaseIdea?.companion ??
          null
    const idea = buildSocialStoryIdeaForPair(primary, companion)
    if (!idea) return null
    return { ...idea, headline: socialStoryHeadline || idea.headline }
  }, [selectedNode, socialStoryBaseIdea, socialStoryCompanionId, socialStoryCompanionOptions, socialStoryHeadline, locale])
  const chronicleIdea = useChronicleIdea(chronicleOffset)
  const bumpMesh = useCallback(() => setMeshRefreshKey((k) => k + 1), [])

  useEffect(() => {
    if (!compactUi) setCompactRailOpen(false)
  }, [compactUi])

  useEffect(() => {
    if (!compactUi || !inspectorNode) return
    void ensureDetails(inspectorNode)
  }, [compactUi, inspectorNode, ensureDetails])

  useEffect(() => {
    if (!socialStoryBaseIdea) {
      setSocialStoryCompanionId(null)
      setSocialStoryHeadline('')
      return
    }
    setSocialStoryCompanionId(socialStoryBaseIdea.companion?.id ?? null)
  }, [socialStoryBaseIdea])

  useEffect(() => {
    if (!socialStoryBaseIdea) return
    const primary = socialStoryBaseIdea.primary
    const companion =
      socialStoryCompanionId === null
        ? null
        : socialStoryCompanionOptions.find((node) => node.id === socialStoryCompanionId) ?? null
    const idea = buildSocialStoryIdeaForPair(primary, companion)
    if (idea) setSocialStoryHeadline(idea.headline)
  }, [socialStoryBaseIdea, socialStoryCompanionId, socialStoryCompanionOptions, locale])

  useEffect(() => {
    if (!socialStoryHash) return
    const primary = nodes.find((n) => n.id === socialStoryHash.primaryId)
    const companion = nodes.find((n) => n.id === socialStoryHash.companionId)
    if (!primary || !companion) return
    setSelectedNodeId(primary.id)
    if (socialStoryHash.open) setSocialStoryOpen(true)
  }, [nodes, socialStoryHash])

  const handleOpenChronicleMoment = useCallback(
    async (moment: ChronicleMoment) => {
      setChroniclesOpen(false)
      setChronicleHash({ yearsAgo: chronicleOffset, open: false, momentId: moment.id })
      setSocialStoryHash(null)

      const catalogId = moment.catalogNodeId ?? moment.parentId
      const parent =
        rawWithCollection.find((n) => n.id === catalogId) ??
        nodes.find((n) => n.id === catalogId)

      const pad = moment.precision === 'day' ? 1.5 : 4
      zoomToTimeRange(moment.year - pad, moment.year + pad)

      if (moment.catalogNodeId && parent) {
        setSelectedNodeId(parent.id)
        setExpandedNodeId(parent.id)
        await ensureDetails(parent)
        if (moment.detailId) setSubSegmentRevealKey((k) => k + 1)
        return
      }

      if (moment.wikipediaUrl) {
        window.open(moment.wikipediaUrl, '_blank', 'noopener,noreferrer')
      }
    },
    [chronicleOffset, rawWithCollection, nodes, ensureDetails, zoomToTimeRange],
  )

  const chronicleHashHandled = useRef<string | null>(null)
  useEffect(() => {
    if (!chronicleHash) return
    setChronicleOffset(chronicleHash.yearsAgo)
    if (chronicleHash.open) setChroniclesOpen(true)
    const moment = findChronicleMomentById(chronicleHash.momentId)
    const key = `${chronicleHash.yearsAgo}:${chronicleHash.momentId ?? ''}:${chronicleHash.open}`
    if (moment && !chronicleHash.open && chronicleHashHandled.current !== key) {
      chronicleHashHandled.current = key
      void handleOpenChronicleMoment(moment)
    }
  }, [chronicleHash, chronicleIdea.moments, chronicleIdea.loading, handleOpenChronicleMoment])

  const handleSelectSegment = useCallback(
    (node: TimelineNode | null) => {
      if (!node) {
        setSelectedNodeId(null)
        setSocialStoryHash(null)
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
      setSocialStoryHash(null)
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
        setSocialStoryHash(null)
        setSelectedNodeId(parentKey)
        return
      }
      // Leave prior "expand related" focus so this segment can open as a first-class parent.
      if (collectionSourceId && collectionSourceId !== parentKey) {
        clearCollection()
      }
      setSocialStoryHash(null)
      setSelectedNodeId(node.metadata?.isDetail ? parentKey : node.id)
      setExpandedNodeId(parentKey)
      void ensureDetails(parentNode)
    },
    [nodes, ensureDetails, resolveParent, expandedNodeId, collectionSourceId, clearCollection],
  )

  const handleExpandCollection = useCallback(
    (node: TimelineNode) => {
      const parentKey = segmentParentId(node)
      const parentNode = resolveParent(node, rawWithCollection)
      if (expandedNodeId && expandedNodeId !== parentKey) {
        setExpandedNodeId(null)
      }
      setSelectedNodeId(parentKey)
      void ensureCollection(
        parentNode,
        zoom.viewport,
        resolveCollectionGroupMode(parentNode),
      ).then((result) => {
        revealBands(tiersNeededForCollection(result.nodes))
      })
    },
    [
      rawWithCollection,
      ensureCollection,
      zoom.viewport,
      revealBands,
      resolveParent,
      expandedNodeId,
    ],
  )

  const openWikipediaOverview = useCallback(
    (node: TimelineNode) => {
      const parentNode = node.metadata?.isDetail === true ? resolveParent(node, nodes) : node
      const qid = normalizeWikidataQid(parentNode.wikidata_id)
      if (!qid) {
        setWikipediaConfirm({ title: parentNode.title, qid: null })
        return
      }
      setWikipediaConfirm({
        title: parentNode.title,
        qid,
        timeStart: parentNode.time_start,
        timeEnd: parentNode.time_end,
      })
    },
    [nodes, resolveParent],
  )

  const handleRequestWikipediaConfirm = useCallback(
    (node: TimelineNode) => {
      const parentKey = segmentParentId(node)
      if (expandedNodeId !== parentKey) return
      openWikipediaOverview(node)
    },
    [expandedNodeId, openWikipediaOverview],
  )

  const handleRequestWikipediaOverview = useCallback(
    (node: TimelineNode, anchor: { left: number; top: number }) => {
      const parentNode = node.metadata?.isDetail === true ? resolveParent(node, nodes) : node
      const parentKey = segmentParentId(node)
      if (compactUi) {
        setSelectedNodeId(parentKey)
        setOverviewBriefs([])
        return
      }
      setOverviewBriefs((prev) => {
        if (prev.some((b) => b.nodeId === parentKey)) {
          return prev.filter((b) => b.nodeId !== parentKey)
        }
        return [
          ...prev,
          {
            nodeId: parentKey,
            title: parentNode.title,
            qid: normalizeWikidataQid(parentNode.wikidata_id),
            timeStart: parentNode.time_start,
            timeEnd: parentNode.time_end,
            left: anchor.left,
            top: anchor.top,
          },
        ]
      })
    },
    [nodes, resolveParent, compactUi],
  )

  const dismissOverviewBriefs = useCallback(() => {
    setOverviewBriefs([])
  }, [])

  const dismissOverviewBrief = useCallback((nodeId: string) => {
    setOverviewBriefs((prev) => prev.filter((b) => b.nodeId !== nodeId))
  }, [])

  const openOverviewDetails = useCallback((brief: SegmentOverviewBrief) => {
    setWikipediaConfirm({
      title: brief.title,
      qid: brief.qid,
      timeStart: brief.timeStart,
      timeEnd: brief.timeEnd,
    })
  }, [])

  const handleRequestDetailWikipedia = useCallback(
    (title: string, wikidataId: string | null, fallbackQid?: string | null) => {
      const qid = normalizeWikidataQid(wikidataId) ?? normalizeWikidataQid(fallbackQid)
      setWikipediaConfirm({ title, qid })
    },
    [],
  )

  const cancelWikipediaConfirm = useCallback(() => {
    setWikipediaConfirm(null)
  }, [])

  const openWikipediaArticle = useCallback((url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer')
    setWikipediaConfirm(null)
  }, [])

  const handleFocusSegmentConsumed = useCallback(() => {
    setFocusSegmentId(null)
  }, [])

  const handleZoomToSegment = useCallback(
    (node: TimelineNode) => {
      const parentKey = segmentParentId(node)
      const target =
        node.metadata?.isDetail === true
          ? rawNodes.find((n) => n.id === parentKey) ?? node
          : node
      const span = target.time_end - target.time_start
      if (span < 0.5) {
        zoomToTimeRange(target.time_start - 10, target.time_end + 10, 0)
      } else {
        // 0.28 of the span on each side ≈ 18% viewport margin.
        zoomToTimeRange(target.time_start, target.time_end, 0.28)
      }
      setSelectedNodeId(target.id)
      setFocusSegmentId(target.id)
    },
    [rawNodes, zoomToTimeRange],
  )

  const confirmWikipediaOpen = useCallback((url: string) => {
    openWikipediaArticle(url)
  }, [openWikipediaArticle])

  const handleOpenSocialStoryForNode = useCallback(
    (node: TimelineNode) => {
      const idea = buildSocialStoryIdea(node, nodes)
      if (!idea?.companion) return
      setChronicleHash(null)
      setSocialStoryHash({
        primaryId: idea.primary.id,
        companionId: idea.companion.id,
        open: true,
      })
      setSocialStoryOpen(true)
    },
    [nodes],
  )

  const handlePreviewSocialStory = useCallback(() => {
    if (!socialStoryIdea) return
    setSocialStoryHash(
      socialStoryIdea.companion
        ? {
            primaryId: socialStoryIdea.primary.id,
            companionId: socialStoryIdea.companion.id,
            open: true,
          }
        : null,
    )
    setTimeWindow(socialStoryIdea.viewport)
    zoomToTimeRange(socialStoryIdea.viewport.timeMin, socialStoryIdea.viewport.timeMax)
  }, [socialStoryIdea, zoomToTimeRange])

  const handleCopySocialStoryLink = useCallback(async () => {
    if (!socialStoryIdea) return
    const url = buildAppShareUrl(
      zoom.level,
      socialStoryIdea.viewport,
      null,
      socialStoryIdea.companion
        ? {
            primaryId: socialStoryIdea.primary.id,
            companionId: socialStoryIdea.companion.id,
            open: true,
          }
        : null,
    )
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      window.prompt('Copy this link:', url)
    }
  }, [socialStoryIdea, zoom.level])

  const handleExportSocialStoryImage = useCallback((images?: { primary: string | null; companion: string | null }) => {
    if (!socialStoryIdea) return
    const tryLoadWikidataImage = async (wikidataId: string | null) => {
      if (!wikidataId) return null
      const src = await fetchWikidataImageUrl(wikidataId, 720)
      if (!src) return null
      return loadImageForCanvas(src, 720)
    }
    const tryLoadImageSource = async (src: string | null | undefined) => {
      if (!src) return null
      return loadImageForCanvas(src, 720)
    }
    const exportImage = async () => {
      const width = 1080
      const height = 1350
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      const [primaryImage, companionImage] = await Promise.all([
        images?.primary
          ? tryLoadImageSource(images.primary)
          : tryLoadWikidataImage(socialStoryIdea.primary.wikidata_id),
        images?.companion
          ? tryLoadImageSource(images.companion)
          : tryLoadWikidataImage(socialStoryIdea.companion?.wikidata_id ?? null),
      ])

      const gradient = ctx.createLinearGradient(0, 0, width, height)
      gradient.addColorStop(0, '#eef4ff')
      gradient.addColorStop(1, '#f7ecff')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, width, height)

      ctx.fillStyle = '#64748b'
      ctx.font = '700 30px Inter, Arial, sans-serif'
      ctx.letterSpacing = '2px'
      ctx.fillText('DID YOU KNOW?', 72, 92)

      ctx.fillStyle = '#0f172a'
      const drawWrapped = (text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines: number, font: string) => {
        ctx.font = font
        const words = text.split(/\s+/)
        const lines: string[] = []
        let current = ''
        for (const word of words) {
          const next = current ? `${current} ${word}` : word
          if (ctx.measureText(next).width > maxWidth && current) {
            lines.push(current)
            current = word
            if (lines.length === maxLines - 1) break
          } else {
            current = next
          }
        }
        if (current && lines.length < maxLines) lines.push(current)
        lines.forEach((line, index) => ctx.fillText(line, x, y + index * lineHeight))
      }
      drawWrapped(socialStoryIdea.headline, 72, 160, width - 144, 58, 4, '700 56px Inter, Arial, sans-serif')

      const cardTop = 430
      const hasCompanion = Boolean(socialStoryIdea.companion)
      const portraitW = hasCompanion ? 432 : 936
      const portraitH = 540
      const gap = 24
      const drawPortrait = (
        x: number,
        title: string,
        timeStart: number,
        timeEnd: number,
        image: HTMLImageElement | null,
        dark: boolean,
      ) => {
        ctx.save()
        ctx.beginPath()
        ctx.roundRect(x, cardTop, portraitW, portraitH, 28)
        ctx.clip()
        if (image) {
          const scale = Math.max(portraitW / image.width, portraitH / image.height)
          const drawW = image.width * scale
          const drawH = image.height * scale
          const dx = x + (portraitW - drawW) / 2
          const dy = cardTop + (portraitH - drawH) / 2
          ctx.drawImage(image, dx, dy, drawW, drawH)
        } else {
          const g = ctx.createLinearGradient(x, cardTop, x + portraitW, cardTop + portraitH)
          g.addColorStop(0, dark ? 'rgba(15,23,42,0.88)' : 'rgba(37,99,235,0.2)')
          g.addColorStop(1, dark ? 'rgba(59,130,246,0.36)' : 'rgba(244,114,182,0.18)')
          ctx.fillStyle = g
          ctx.fillRect(x, cardTop, portraitW, portraitH)
        }
        ctx.restore()
        ctx.strokeStyle = 'rgba(15,23,42,0.08)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.roundRect(x, cardTop, portraitW, portraitH, 28)
        ctx.stroke()

        const badgeText = formatTimeRange(timeStart, timeEnd)
        ctx.font = '700 22px Inter, Arial, sans-serif'
        const badgePadX = 16
        const badgeTextW = ctx.measureText(badgeText).width
        const badgeW = badgeTextW + badgePadX * 2
        const badgeH = 36
        const badgeX = x + 16
        const badgeY = cardTop + 16
        ctx.fillStyle = dark ? 'rgba(15,23,42,0.78)' : 'rgba(255,255,255,0.9)'
        ctx.beginPath()
        ctx.roundRect(badgeX, badgeY, badgeW, badgeH, badgeH / 2)
        ctx.fill()
        ctx.fillStyle = dark ? 'rgba(255,255,255,0.96)' : '#0f172a'
        ctx.fillText(badgeText, badgeX + badgePadX, badgeY + 25)

        ctx.fillStyle = dark ? 'rgba(255,255,255,0.94)' : '#0f172a'
        ctx.font = '700 26px Inter, Arial, sans-serif'
        drawWrapped(title, x + 24, cardTop + portraitH - 54, portraitW - 48, 30, 2, '700 26px Inter, Arial, sans-serif')
      }

      drawPortrait(72, socialStoryIdea.primary.title, socialStoryIdea.primary.time_start, socialStoryIdea.primary.time_end, primaryImage, true)
      if (socialStoryIdea.companion) {
        drawPortrait(
          72 + portraitW + gap,
          socialStoryIdea.companion.title,
          socialStoryIdea.companion.time_start,
          socialStoryIdea.companion.time_end,
          companionImage,
          false,
        )
      }

      ctx.fillStyle = '#334155'
      drawWrapped(socialStoryIdea.subhead, 72, 1038, width - 144, 38, 3, '500 28px Inter, Arial, sans-serif')

      ctx.fillStyle = '#64748b'
      ctx.font = '500 24px Inter, Arial, sans-serif'
      ctx.fillText(`${socialStoryIdea.overlapLabel} · ${socialStoryIdea.viewport.timeMin} to ${socialStoryIdea.viewport.timeMax}`, 72, 1224)

      ctx.fillStyle = '#0f172a'
      ctx.font = '700 24px Inter, Arial, sans-serif'
      ctx.fillText('time.typology.network', 72, 1278)

      canvas.toBlob((blob) => {
        if (!blob) return
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `time-story-${socialStoryIdea.primary.id}-${socialStoryIdea.companion?.id ?? 'solo'}.png`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
      }, 'image/png')
    }
    void exportImage()
  }, [socialStoryIdea])

  const handlePreviewChronicle = useCallback(() => {
    if (!chronicleIdea) return
    setChronicleHash({ yearsAgo: chronicleIdea.yearsAgo, open: false })
    setTimeWindow(chronicleIdea.viewport)
    zoomToTimeRange(chronicleIdea.viewport.timeMin, chronicleIdea.viewport.timeMax)
  }, [chronicleIdea, zoomToTimeRange])

  const handleCopyChronicleLink = useCallback(async () => {
    if (!chronicleIdea) return
    const url = buildAppShareUrl(
      zoom.level,
      chronicleIdea.viewport,
      personalSegment,
      null,
      { yearsAgo: chronicleIdea.yearsAgo, open: true },
    )
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      window.prompt('Copy this link:', url)
    }
  }, [chronicleIdea, zoom.level, personalSegment])

  const handleExportChronicleImage = useCallback(() => {
    if (!chronicleIdea) return
    void exportChronicleInstagramImage(
      chronicleIdea,
      t.modals.chronicles.cardKicker,
      t.modals.chronicles.momentKinds,
      t.modals.chronicles.yearOnly,
      locale,
    )
  }, [chronicleIdea, t.modals.chronicles, locale])

  const statusSuffix = loading
    ? ` · ${t.status.loading}`
    : loadingParentId
      ? ` · ${t.status.loadingDetails}`
      : loadingSourceId
        ? ` · ${t.status.loadingRelated}`
        : loadingThemeId
          ? ` · ${t.status.loadingTheme}`
          : error
            ? ` · ${error}`
            : null

  const emptyHint =
    !loading && !error && nodes.length === 0
      ? t.empty.noEvents
      : null

  return (
    <div
      className={`timeline-shell${compactUi ? ' is-compact-ui' : ''}${
        compactUi && inspectorNode && !wikipediaConfirm ? ' has-inspector' : ''
      }${compactUi && compactRailOpen ? ' is-compact-rail-open' : ''}`}
    >
      <header className={`timeline-chrome${compactUi ? ' is-overlay' : ''}`}>
        <div className="timeline-chrome-top">
          <h1 className="timeline-title">time</h1>
          <div className="timeline-chrome-actions">
            <button
              type="button"
              className="timeline-chrome-btn"
              onClick={() => setAuthOpen(true)}
            >
              {auth.profile ? auth.profile.displayName ?? t.chrome.account : t.chrome.signIn}
            </button>
            {compactUi ? (
              <>
                <ThemeToggle theme={theme} onToggle={toggleTheme} labels={t.theme} />
                <ChromeMoreMenu label={t.chrome.more}>
                  <LanguageSelect locale={locale} onChange={setLocale} languageLabel={t.language.label} />
                  <button
                    type="button"
                    className="timeline-chrome-btn"
                    role="menuitem"
                    disabled={!selectedNode}
                    onClick={() => {
                      if (selectedNode) handleOpenSocialStoryForNode(selectedNode)
                    }}
                  >
                    {t.chrome.compare}
                  </button>
                  <button
                    type="button"
                    className="timeline-chrome-btn"
                    role="menuitem"
                    disabled={!selectedNode && !socialStoryIdea}
                    onClick={() => {
                      if (socialStoryIdea) {
                        handleExportSocialStoryImage()
                        return
                      }
                      if (selectedNode) handleOpenSocialStoryForNode(selectedNode)
                    }}
                  >
                    {t.chrome.export}
                  </button>
                  <button
                    type="button"
                    className="timeline-chrome-btn"
                    role="menuitem"
                    onClick={() => setAboutOpen(true)}
                  >
                    {t.chrome.about}
                  </button>
                  <VersionBadge inline />
                </ChromeMoreMenu>
              </>
            ) : (
              <>
                <LanguageSelect locale={locale} onChange={setLocale} languageLabel={t.language.label} />
                <ThemeToggle theme={theme} onToggle={toggleTheme} labels={t.theme} />
                <button
                  type="button"
                  className="timeline-chrome-btn"
                  onClick={() => setAboutOpen(true)}
                >
                  {t.chrome.about}
                </button>
                <VersionBadge inline />
              </>
            )}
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
          sidebarCollapsed={railCollapsed}
          tierFilters={filters}
          onToggleSidebar={handleToggleSidebar}
          onToggleTierFilter={toggleFilter}
          onResetTierFilters={resetTierFilters}
          selectedNodeId={selectedNodeId}
          expandedNodeId={expandedNodeId}
          expandedDetails={expandedDetails}
          loadingDetailsParentId={loadingParentId}
          activeThemeId={activeThemeId}
          timeWindow={timeWindow}
          personalSegment={personalSegment}
          emptyHint={emptyHint}
          onCycleTier={cycleTier}
          onSoloTier={soloTier}
          onPan={panByPixels}
          onStartPanInertia={startPanInertia}
          onCancelPanInertia={cancelPanInertia}
          compactUi={compactUi}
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
          onRequestWikipediaOverview={handleRequestWikipediaOverview}
          overviewBriefs={overviewBriefs}
          onDismissOverviewBriefs={dismissOverviewBriefs}
          onDismissOverviewBrief={dismissOverviewBrief}
          onOpenOverviewDetails={openOverviewDetails}
          onRequestDetailWikipedia={handleRequestDetailWikipedia}
          onZoomToSegment={handleZoomToSegment}
          focusSegmentId={focusSegmentId}
          onFocusSegmentConsumed={handleFocusSegmentConsumed}
          onOpenSocialStory={handleOpenSocialStoryForNode}
          subSegmentRevealKey={subSegmentRevealKey}
          annotationsVisible={annotationsVisible}
          onToggleAnnotationsVisible={toggleAnnotationsVisible}
          rowLayoutMode={rowLayoutMode}
          onRowLayoutModeChange={setRowLayout}
          tierAccentHues={tierAccentHues}
          onTierAccentHueChange={setTierAccentHue}
          onResetTierAccentHue={resetTierAccentHue}
          subYearZoom={isSubYearSnap(zoom.snapIndex)}
        />
        {compactUi && inspectorNode && !wikipediaConfirm ? (
          <SegmentInspectorSheet
            key={inspectorNode.id}
            node={inspectorNode}
            details={inspectorDetails}
            detailsLoading={loadingParentId === inspectorNode.id}
            onClose={() => {
              setSelectedNodeId(null)
              setExpandedNodeId(null)
            }}
            onMoreDetails={() => {
              setWikipediaConfirm({
                title: inspectorNode.title,
                qid: normalizeWikidataQid(inspectorNode.wikidata_id),
                timeStart: inspectorNode.time_start,
                timeEnd: inspectorNode.time_end,
              })
            }}
            onZoom={() => handleZoomToSegment(inspectorNode)}
            onExpand={() => handleExpandSegment(inspectorNode)}
            onCompare={() => handleOpenSocialStoryForNode(inspectorNode)}
            onOpenDetail={(detail) => {
              handleRequestDetailWikipedia(
                detail.title,
                detail.relatedQid ?? null,
                inspectorNode.wikidata_id,
              )
            }}
          />
        ) : null}
      </div>
      <Suspense fallback={null}>
        {authOpen ? (
          <AuthLoginModal
            open={authOpen}
            profile={auth.profile}
            onClose={() => setAuthOpen(false)}
            onSignIn={auth.signInWithPassword}
            onSignUp={auth.signUpWithPassword}
            onSignOut={auth.signOut}
          />
        ) : null}
        {aboutOpen ? <TimelineAboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} /> : null}
        {wikipediaConfirm ? (
          <WikipediaConfirmModal
            open
            title={wikipediaConfirm.title}
            qid={wikipediaConfirm.qid}
            timeStart={wikipediaConfirm.timeStart}
            timeEnd={wikipediaConfirm.timeEnd}
            onConfirm={confirmWikipediaOpen}
            onCancel={cancelWikipediaConfirm}
          />
        ) : null}
        {socialStoryOpen ? (
          <SocialStoryModal
            open={socialStoryOpen}
            idea={socialStoryIdea}
            companionOptions={socialStoryCompanionOptions}
            customHeadline={socialStoryHeadline}
            onClose={() => {
              setSocialStoryOpen(false)
              setSocialStoryHash((prev) => (prev ? { ...prev, open: false } : prev))
            }}
            onHeadlineChange={setSocialStoryHeadline}
            onCompanionChange={setSocialStoryCompanionId}
            onPreview={handlePreviewSocialStory}
            onCopyLink={() => void handleCopySocialStoryLink()}
            onExportImage={handleExportSocialStoryImage}
          />
        ) : null}
        {chroniclesOpen ? (
          <ChroniclesModal
            open={chroniclesOpen}
            idea={chronicleIdea}
            loading={chronicleIdea.loading}
            error={chronicleIdea.error}
            selectedOffset={chronicleOffset}
            onClose={() => {
              setChroniclesOpen(false)
              setChronicleHash((prev) => (prev ? { ...prev, open: false } : prev))
            }}
            onSelectOffset={(offset) => {
              setChronicleOffset(offset)
              setChronicleHash({ yearsAgo: offset, open: true })
            }}
            onPreview={handlePreviewChronicle}
            onCopyLink={() => void handleCopyChronicleLink()}
            onExportImage={handleExportChronicleImage}
            onOpenMoment={(moment) => void handleOpenChronicleMoment(moment)}
          />
        ) : null}
      </Suspense>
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
          setSocialStoryHash(null)
          setSelectedNodeId(node.id)
          setExpandedNodeId(null)
          revealTier(node.lod_tier)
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
        activeThemeId={activeThemeId}
        onSelectTheme={handleSelectTheme}
        auth={auth}
        selectedNode={selectedNode}
        onOpenChronicles={() => {
          setSocialStoryHash(null)
          setSocialStoryOpen(false)
          setChronicleHash({ yearsAgo: chronicleOffset, open: true })
          setChroniclesOpen(true)
        }}
        onLodBandsChanged={() => void reloadLodBands()}
        onMeshRefresh={bumpMesh}
        onAddTemporaryNode={handleAddTemporaryNode}
      />
    </div>
  )
}
