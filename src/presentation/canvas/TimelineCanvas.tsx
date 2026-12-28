import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { SegmentDetailEvent } from '../../data/segmentDetails'
import type { PersonalSegment } from '../../data/types/personalSegment'
import type { TimeWindow } from '../../data/types/timeWindow'
import type { LodBand } from '../../data/types/lodBand'
import type { LodTier, TimelineNode, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import type { Theme } from '../../state/hooks/useTheme'
import type { TierFilterState } from '../../state/tierFilters'
import type { TierExpansionMode } from '../../state/tierExpansion'
import type { TierRowLayoutMode } from '../../state/tierRowLayout'
import type { TierAccentHueOverrides } from '../../state/tierAccentColors'
import { tierLabelWidth } from '../../state/tierSidebar'
import { useLocale } from '../../state/hooks/useLocale'
import { useSegmentThumbnailImage } from '../../state/hooks/useSegmentThumbnail'
import { SegmentOverviewBriefs, type SegmentOverviewBrief } from '../components/SegmentOverviewBriefs'
import { SegmentAnnotations } from '../components/SegmentAnnotations'
import { SegmentRelationFlows } from '../components/SegmentRelationFlows'
import { CollectionGroupHeaders } from '../components/CollectionGroupHeaders'
import { layoutCollectionGroupHeaders } from '../components/collectionGroupLayout'
import { SegmentThumbnails } from '../components/SegmentThumbnails'
import { EMPTY_MULTI_TAP, registerMultiTap, type MultiTapState } from '../../state/doubleTap'
import { segmentParentId } from '../../data/segmentDetails'
import { expandedGroupBounds } from '../../state/segmentAgeAxis'
import { yearToX } from '../../state/timeAxis'
import { TierLabelColumn } from '../components/TierLabelColumn'
import { TimeframeFocusVeil } from '../components/TimeframeFocusOverlay'
import { TimelineYearBubble } from '../components/TimelineYearBubble'
import { TimelineAxisBar } from './TimelineAxisBar'
import { drawTimelineGrid, drawTimelineNodes } from './drawGrid'
import { hitTestSegment } from './segmentHitTest'
import { layoutTimeline, type TimelineLayout } from './tierLayout'

const DOUBLE_TAP_MS = 520
const DOUBLE_TAP_PX = 36
const TAP_MOVE_CANCEL_PX = 10
const PAN_DEAD_ZONE_PX = 10
const MOUSE_PAN_DEAD_ZONE_PX = 2
const PINCH_MIN_DELTA_PX = 12
const PINCH_DAMP = 0.42
const PINCH_PAN_COOLDOWN_MS = 150
/** Block Wikipedia right after expand (pointer double-tap + dblclick fire together). */
const EXPAND_TO_WIKI_COOLDOWN_MS = 800

function segmentCenterY(
  layout: TimelineLayout,
  targetId: string,
  expandedNodeId: string | null,
  viewport: ViewportBounds,
  plotWidth: number,
  scaleMode: TimeScaleMode,
): number | null {
  if (expandedNodeId === targetId) {
    const bounds = expandedGroupBounds(
      layout.rows,
      targetId,
      viewport,
      plotWidth,
      scaleMode,
      layout.highlightRevealHeight ?? 0,
    )
    if (bounds) return (bounds.yTop + bounds.yBottom) / 2
  }
  const row =
    layout.rows.find((r) => r.node.id === targetId && !r.isDetail) ??
    layout.rows.find((r) => r.node.id === targetId)
  if (!row) return null
  return row.y + row.barHeight / 2
}

function readCssPx(el: Element | null, name: string): number {
  if (!el) return 0
  const raw = getComputedStyle(el).getPropertyValue(name)
  const n = Number.parseFloat(raw)
  return Number.isFinite(n) ? n : 0
}

function scrollPlotToCenterY(
  scrollEl: HTMLElement,
  centerY: number,
  insets?: { top: number; bottom: number },
) {
  const topInset = Math.max(0, insets?.top ?? 0)
  const bottomInset = Math.max(0, insets?.bottom ?? 0)
  const visibleH = Math.max(40, scrollEl.clientHeight - topInset - bottomInset)
  const maxScroll = Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight)
  const top = Math.min(maxScroll, Math.max(0, centerY - topInset - visibleH / 2))
  scrollEl.scrollTo({ top, behavior: 'smooth' })
}
const FOCUS_LENS_PAD_X = 18
const FOCUS_LENS_PAD_Y = 12
const FOCUS_LENS_RADIUS = 24
const FOCUS_LENS_SHADOW = 26

function buildFocusLensPath(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
) {
  ctx.beginPath()
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, FOCUS_LENS_RADIUS)
}

function selectedLensRect(
  layout: TimelineLayout,
  selectedNodeId: string | null,
  expandedNodeId: string | null,
  viewport: ViewportBounds,
  scaleMode: TimeScaleMode,
  width: number,
): { x: number; y: number; w: number; h: number } | null {
  if (!selectedNodeId || expandedNodeId || width <= 0) return null
  const row = layout.rows.find((entry) => entry.node.id === selectedNodeId)
  if (!row) return null
  const x0 = yearToX(row.node.time_start, viewport, width, scaleMode)
  const x1 = yearToX(row.node.time_end, viewport, width, scaleMode)
  const barW = Math.max(x1 - x0, row.barHeight)
  const left = Math.max(x0 - FOCUS_LENS_PAD_X, 0)
  const top = Math.max(row.y - FOCUS_LENS_PAD_Y, 0)
  const right = Math.min(x0 + barW + FOCUS_LENS_PAD_X, width)
  const bottom = row.y + row.barHeight + FOCUS_LENS_PAD_Y
  return {
    x: left,
    y: top,
    w: Math.max(right - left, row.barHeight + FOCUS_LENS_PAD_X * 2),
    h: Math.max(bottom - top, row.barHeight + FOCUS_LENS_PAD_Y * 2),
  }
}

function ensureScratchCanvas(
  prev: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null,
  width: number,
  height: number,
  dpr: number,
) {
  const pixelW = Math.max(1, Math.floor(width * dpr))
  const pixelH = Math.max(1, Math.floor(height * dpr))
  const canvas = prev?.canvas ?? document.createElement('canvas')
  if (canvas.width !== pixelW) canvas.width = pixelW
  if (canvas.height !== pixelH) canvas.height = pixelH
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)
  return { canvas, ctx }
}

export interface TimelineCanvasProps {
  theme: Theme
  nodes: TimelineNode[]
  viewport: ViewportBounds
  scaleMode: TimeScaleMode
  expansion: Record<LodTier, TierExpansionMode>
  sidebarCollapsed: boolean
  tierFilters: TierFilterState
  emptyHint?: string | null
  onToggleSidebar: () => void
  onCycleTier: (tier: LodTier) => void
  onSoloTier: (tier: LodTier) => void
  onToggleTierFilter: (tier: LodTier, filterId: string) => void
  onResetTierFilters: (tier: LodTier) => void
  onPan: (deltaPx: number, width: number) => void
  onStartPanInertia?: (velocityPxPerMs: number, width: number) => void
  onCancelPanInertia?: () => void
  onZoomAt: (x: number, width: number, wheelDelta: number) => void
  onPinchZoomAt: (x: number, width: number, scaleFactor: number) => void
  compactUi?: boolean
  selectedNodeId: string | null
  expandedNodeId: string | null
  expandedDetails: SegmentDetailEvent[]
  loadingDetailsParentId?: string | null
  activeThemeId?: string | null
  timeWindow: TimeWindow | null
  personalSegment: PersonalSegment | null
  onSelectSegment: (node: TimelineNode | null) => void
  onExpandSegment: (node: TimelineNode) => void
  onRequestWikipediaConfirm: (node: TimelineNode) => void
  onRequestWikipediaOverview: (node: TimelineNode, anchor: { left: number; top: number }) => void
  overviewBriefs?: SegmentOverviewBrief[]
  onDismissOverviewBriefs?: () => void
  onDismissOverviewBrief?: (nodeId: string) => void
  onOpenOverviewDetails?: (brief: SegmentOverviewBrief) => void
  onRequestDetailWikipedia?: (
    title: string,
    wikidataId: string | null,
    fallbackQid?: string | null,
  ) => void
  onZoomToSegment?: (node: TimelineNode) => void
  focusSegmentId?: string | null
  onFocusSegmentConsumed?: () => void
  subSegmentRevealKey?: number
  displayTiers: LodTier[]
  tierLabelMap?: Record<string, string>
  lodBands: LodBand[]
  onRevealLodBand: (bandId: LodTier) => void
  onExpandCollection: (node: TimelineNode) => void
  onOpenSocialStory?: (node: TimelineNode) => void
  annotationsVisible?: boolean
  onToggleAnnotationsVisible?: () => void
  collectionSourceId?: string | null
  themeAnchorIds?: readonly string[]
  rowLayoutMode: TierRowLayoutMode
  onRowLayoutModeChange: (mode: TierRowLayoutMode) => void
  tierAccentHues: TierAccentHueOverrides
  onTierAccentHueChange: (tier: LodTier, hue: number) => void
  onResetTierAccentHue: (tier: LodTier) => void
  subYearZoom?: boolean
}

export function TimelineCanvas({
  theme,
  nodes,
  viewport,
  scaleMode,
  expansion,
  sidebarCollapsed,
  tierFilters,
  emptyHint,
  onToggleSidebar,
  onCycleTier,
  onSoloTier,
  onToggleTierFilter,
  onResetTierFilters,
  onPan,
  onStartPanInertia,
  onCancelPanInertia,
  onZoomAt,
  onPinchZoomAt,
  compactUi = false,
  selectedNodeId,
  expandedNodeId,
  expandedDetails,
  loadingDetailsParentId = null,
  activeThemeId = null,
  timeWindow,
  personalSegment,
  onSelectSegment,
  onExpandSegment,
  onRequestWikipediaConfirm,
  onRequestWikipediaOverview,
  overviewBriefs = [],
  onDismissOverviewBriefs,
  onDismissOverviewBrief,
  onOpenOverviewDetails,
  onRequestDetailWikipedia,
  onZoomToSegment,
  focusSegmentId = null,
  onFocusSegmentConsumed,
  subSegmentRevealKey = 0,
  annotationsVisible = true,
  onToggleAnnotationsVisible,
  displayTiers,
  tierLabelMap,
  lodBands,
  onRevealLodBand,
  onExpandCollection,
  onOpenSocialStory,
  collectionSourceId = null,
  themeAnchorIds = [],
  rowLayoutMode,
  onRowLayoutModeChange,
  tierAccentHues,
  onTierAccentHueChange,
  onResetTierAccentHue,
  subYearZoom = false,
}: TimelineCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const panRef = useRef<{
    tracking: boolean
    active: boolean
    axis: 'pending' | 'x' | 'y'
    lastX: number
    startX: number
    startY: number
    lastT: number
    vx: number
    pointerType: string
  }>({
    tracking: false,
    active: false,
    axis: 'pending',
    lastX: 0,
    startX: 0,
    startY: 0,
    lastT: 0,
    vx: 0,
    pointerType: 'mouse',
  })
  const panDeltaRef = useRef(0)
  const panFlushRafRef = useRef(0)
  const paintRafRef = useRef(0)
  const nodeLayerRef = useRef<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null>(null)
  const blurLayerRef = useRef<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null>(null)
  const lastTapRef = useRef<MultiTapState>(EMPTY_MULTI_TAP)
  const pendingSelectRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pinchRef = useRef<{ active: boolean; dist: number; cooldownUntil: number }>({
    active: false,
    dist: 0,
    cooldownUntil: 0,
  })
  const lastExpandGestureRef = useRef<{ parentKey: string; at: number } | null>(null)
  const pointerDoubleHandledAtRef = useRef(0)
  const pendingScrollTargetId = useRef<string | null>(null)
  const [hostSize, setHostSize] = useState({ width: 0, height: 0 })
  const labelWidth = tierLabelWidth(sidebarCollapsed)
  const { locale } = useLocale()

  const expandedParentNode = useMemo(
    () => (expandedNodeId ? nodes.find((n) => n.id === expandedNodeId) ?? null : null),
    [nodes, expandedNodeId],
  )
  const expandedBackdropImage = useSegmentThumbnailImage(
    expandedParentNode?.wikidata_id ?? null,
    expandedParentNode?.title ?? null,
    480,
  )

  const [highlightRevealHeight, setHighlightRevealHeight] = useState(0)

  useEffect(() => {
    setHighlightRevealHeight(0)
  }, [expandedNodeId, viewport.timeMin, viewport.timeMax])

  const layout = useMemo(
    () =>
      layoutTimeline(
        nodes,
        expansion,
        {
          expandedNodeId,
          selectedNodeId,
          expandedDetails,
          activeThemeId,
          collectionSourceId,
          themeAnchorIds,
          highlightRevealHeight,
          viewport,
        },
        displayTiers,
        rowLayoutMode,
      ),
    [nodes, expansion, expandedNodeId, selectedNodeId, expandedDetails, activeThemeId, collectionSourceId, themeAnchorIds, displayTiers, rowLayoutMode, highlightRevealHeight, viewport],
  )

  const resolveSegmentNode = useCallback(
    (nodeId: string): TimelineNode | null =>
      nodes.find((n) => n.id === nodeId) ??
      layout.rows.find((r) => r.node.id === nodeId)?.node ??
      null,
    [nodes, layout.rows],
  )

  const zoomSegmentInView = useCallback(
    (node: TimelineNode) => {
      onZoomToSegment?.(node)
    },
    [onZoomToSegment],
  )

  useEffect(() => {
    if (focusSegmentId) pendingScrollTargetId.current = focusSegmentId
  }, [focusSegmentId])

  useEffect(() => {
    const targetId = pendingScrollTargetId.current ?? focusSegmentId
    if (!targetId) return
    const scrollEl = scrollRef.current
    if (!scrollEl || hostSize.width <= 0) return

    const centerY = segmentCenterY(
      layout,
      targetId,
      expandedNodeId,
      viewport,
      hostSize.width,
      scaleMode,
    )
    if (centerY == null) return

    pendingScrollTargetId.current = null
    onFocusSegmentConsumed?.()

    const shell = scrollEl.closest('.timeline-shell')
    const topInset = compactUi ? readCssPx(shell, '--compact-chrome-height') : 0
    const bottomInset =
      compactUi && (selectedNodeId || focusSegmentId)
        ? readCssPx(shell, '--timeline-inspector-stack')
        : 0

    requestAnimationFrame(() =>
      scrollPlotToCenterY(scrollEl, centerY, { top: topInset, bottom: bottomInset }),
    )
  }, [
    layout,
    viewport,
    expandedNodeId,
    hostSize.width,
    hostSize.height,
    scaleMode,
    compactUi,
    selectedNodeId,
    focusSegmentId,
    onFocusSegmentConsumed,
  ])

  useEffect(() => {
    if (!expandedNodeId) lastExpandGestureRef.current = null
  }, [expandedNodeId])
  const scrollAreaHeight = hostSize.height > 0 ? hostSize.height : 0
  const hasSegments = useMemo(
    () => nodes.some((n) => n.metadata?.isDetail !== true),
    [nodes],
  )
  const contentHeight =
    scrollAreaHeight <= 0
      ? layout.plotHeight
      : hasSegments
        ? Math.max(layout.plotHeight, scrollAreaHeight)
        : scrollAreaHeight

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const measure = () => {
      const { width, height } = host.getBoundingClientRect()
      setHostSize({ width, height })
    }

    const ro = new ResizeObserver(measure)
    ro.observe(host)
    measure()
    return () => ro.disconnect()
  }, [])

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    const scrollEl = scrollRef.current
    if (!canvas || hostSize.width <= 0 || contentHeight <= 0) return

    const paint = () => {
      const dpr = window.devicePixelRatio || 1
      const width = hostSize.width
      const viewH = hostSize.height || scrollEl?.clientHeight || 0
      const scrollTop = scrollEl?.scrollTop ?? 0
      if (viewH <= 0) return

      const pixelW = Math.floor(width * dpr)
      const pixelH = Math.floor(viewH * dpr)
      if (canvas.width !== pixelW) canvas.width = pixelW
      if (canvas.height !== pixelH) canvas.height = pixelH
      canvas.style.width = '100%'
      canvas.style.height = '100%'

      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, viewH)

      const overscan = 160
      const viewTop = Math.max(0, scrollTop - overscan)
      const viewBottom = scrollTop + viewH + overscan

      ctx.save()
      ctx.translate(0, -scrollTop)
      ctx.beginPath()
      ctx.rect(0, viewTop, width, viewBottom - viewTop)
      ctx.clip()

      const base = {
        ctx,
        width,
        height: contentHeight,
        dpr,
        viewport,
        scaleMode,
        plotHeight: layout.plotHeight,
        gridHeight: viewBottom,
        gridTop: viewTop,
        theme,
      }
      drawTimelineGrid(base)
      const nodeDrawOptions = {
        expandedNodeId,
        timeWindow,
        personalSegment,
        tierLabelWidth: labelWidth,
        expandedBackdropImage,
        viewTop,
        viewBottom,
      }
      const focusRect = selectedLensRect(
        layout,
        selectedNodeId,
        expandedNodeId,
        viewport,
        scaleMode,
        width,
      )
      if (!focusRect) {
        drawTimelineNodes(base, layout, nodeDrawOptions)
        ctx.restore()
        return
      }

      const nodeLayer = ensureScratchCanvas(nodeLayerRef.current, width, viewH, dpr)
      if (!nodeLayer) {
        drawTimelineNodes(base, layout, nodeDrawOptions)
        ctx.restore()
        return
      }
      nodeLayerRef.current = nodeLayer
      nodeLayer.ctx.save()
      nodeLayer.ctx.translate(0, -scrollTop)
      drawTimelineNodes({ ...base, ctx: nodeLayer.ctx, height: contentHeight }, layout, nodeDrawOptions)
      nodeLayer.ctx.restore()

      const blurLayer = ensureScratchCanvas(blurLayerRef.current, width, viewH, dpr)
      const blit = (source: HTMLCanvasElement) => {
        ctx.drawImage(
          source,
          0,
          0,
          source.width,
          source.height,
          0,
          scrollTop,
          width,
          viewH,
        )
      }
      if (!blurLayer) {
        blit(nodeLayer.canvas)
      } else {
        blurLayerRef.current = blurLayer
        blurLayer.ctx.filter = 'blur(2px) saturate(0.99)'
        blurLayer.ctx.drawImage(nodeLayer.canvas, 0, 0, width, viewH)
        blurLayer.ctx.filter = 'none'

        ctx.save()
        blit(blurLayer.canvas)
        ctx.fillStyle = 'rgba(244, 247, 252, 0.06)'
        ctx.fillRect(0, viewTop, width, viewBottom - viewTop)
        buildFocusLensPath(ctx, focusRect)
        ctx.clip()
        blit(nodeLayer.canvas)
        ctx.restore()
      }

      ctx.save()
      ctx.shadowColor = 'rgba(15, 23, 42, 0.22)'
      ctx.shadowBlur = FOCUS_LENS_SHADOW
      ctx.fillStyle = 'rgba(255,255,255,0.10)'
      buildFocusLensPath(ctx, focusRect)
      ctx.fill()
      ctx.restore()

      ctx.save()
      buildFocusLensPath(ctx, focusRect)
      const edgeGlow = ctx.createLinearGradient(
        focusRect.x,
        focusRect.y,
        focusRect.x,
        focusRect.y + focusRect.h,
      )
      edgeGlow.addColorStop(0, 'rgba(255,255,255,0.78)')
      edgeGlow.addColorStop(0.18, 'rgba(255,255,255,0.18)')
      edgeGlow.addColorStop(0.82, 'rgba(255,255,255,0.12)')
      edgeGlow.addColorStop(1, 'rgba(15,23,42,0.14)')
      ctx.strokeStyle = edgeGlow
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.restore()
      ctx.restore()
    }

    const schedulePaint = () => {
      if (paintRafRef.current) return
      paintRafRef.current = requestAnimationFrame(() => {
        paintRafRef.current = 0
        paint()
      })
    }

    paint()
    scrollEl?.addEventListener('scroll', schedulePaint, { passive: true })
    return () => {
      scrollEl?.removeEventListener('scroll', schedulePaint)
      if (paintRafRef.current) cancelAnimationFrame(paintRafRef.current)
      paintRafRef.current = 0
    }
  }, [
    nodes,
    viewport,
    scaleMode,
    expansion,
    layout,
    hostSize.width,
    hostSize.height,
    contentHeight,
    theme,
    expandedNodeId,
    selectedNodeId,
    timeWindow,
    personalSegment,
    tierAccentHues,
    locale,
    labelWidth,
    expandedBackdropImage,
  ])

  const collectionGroupHeaders = useMemo(
    () =>
      layoutCollectionGroupHeaders(
        layout,
        collectionSourceId,
        viewport,
        hostSize.width,
        scaleMode,
        labelWidth,
      ),
    [layout, collectionSourceId, viewport, hostSize.width, scaleMode, labelWidth],
  )

  const expandFromLabel = useCallback(
    (nodeId: string) => {
      if (pendingSelectRef.current) {
        clearTimeout(pendingSelectRef.current)
        pendingSelectRef.current = null
      }
      const node = nodes.find((n) => n.id === nodeId)
      if (!node) return
      const parentKey = segmentParentId(node)
      lastExpandGestureRef.current = { parentKey, at: Date.now() }
      pointerDoubleHandledAtRef.current = Date.now()
      onExpandSegment(node)
    },
    [nodes, onExpandSegment],
  )

  const expandCollectionFromLabel = useCallback(
    (nodeId: string) => {
      const node = nodes.find((n) => n.id === nodeId)
      if (!node) return
      onExpandCollection(node)
    },
    [nodes, onExpandCollection],
  )

  useEffect(() => {
    const el = plotRef.current
    const scrollEl = scrollRef.current
    if (!el || !scrollEl) return

    const plotPoint = (clientX: number, clientY: number) => {
      const rect = el.getBoundingClientRect()
      const scrollTop = scrollEl.scrollTop
      return {
        x: clientX - rect.left,
        y: clientY - rect.top + scrollTop,
        width: rect.width,
      }
    }

    const clearPendingSelect = () => {
      if (pendingSelectRef.current) {
        clearTimeout(pendingSelectRef.current)
        pendingSelectRef.current = null
      }
    }

    const segmentAt = (clientX: number, clientY: number) => {
      const { x, y, width } = plotPoint(clientX, clientY)
      if (width <= 0) return null
      return hitTestSegment(x, y, layout, viewport, scaleMode, width, labelWidth, expandedNodeId)
    }

    const handleSegmentDoubleTap = (clientX: number, clientY: number, shiftKey = false) => {
      const node = segmentAt(clientX, clientY)
      if (!node) return false
      clearPendingSelect()
      const parentKey = segmentParentId(node)
      const now = Date.now()
      pointerDoubleHandledAtRef.current = now

      if (shiftKey) {
        onExpandCollection(node)
        return true
      }

      if (expandedNodeId === parentKey && node.metadata?.isDetail === true) {
        const recent = lastExpandGestureRef.current
        if (
          recent &&
          recent.parentKey === parentKey &&
          now - recent.at < EXPAND_TO_WIKI_COOLDOWN_MS
        ) {
          return true
        }
        onSelectSegment(node)
        return true
      }

      if (expandedNodeId === parentKey) {
        const recent = lastExpandGestureRef.current
        if (
          recent &&
          recent.parentKey === parentKey &&
          now - recent.at < EXPAND_TO_WIKI_COOLDOWN_MS
        ) {
          return true
        }
        onRequestWikipediaConfirm(node)
        return true
      }

      onExpandSegment(node)
      lastExpandGestureRef.current = { parentKey, at: now }
      return true
    }

    const handleSegmentTripleTap = (clientX: number, clientY: number) => {
      if (!onZoomToSegment) return false
      const node = segmentAt(clientX, clientY)
      if (!node) return false
      clearPendingSelect()
      pointerDoubleHandledAtRef.current = Date.now()
      zoomSegmentInView(node)
      return true
    }

    const scheduleSelectAt = (clientX: number, clientY: number) => {
      const node = segmentAt(clientX, clientY)
      clearPendingSelect()
      pendingSelectRef.current = setTimeout(() => {
        pendingSelectRef.current = null
        onSelectSegment(node)
      }, DOUBLE_TAP_MS)
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      onCancelPanInertia?.()
      const target = e.target as HTMLElement
      if (
        target.closest(
          '.tier-label-btn, .tier-label-settings-btn, .tier-sidebar-toggle, .tier-lod-bands-toggle, .tier-filter-menu, .tier-lod-bands-menu, .timeline-nav-dock, .segment-pill-label-wrap, .segment-pill-label, .segment-external-label-wrap, .segment-label-actions, .segment-annotation-external, .segment-sub-annotation-wrap, .segment-detail-cluster-wrap, .segment-detail-cluster, .segment-detail-cluster-item, .segment-related-tooltip, .segment-overview-brief, .segment-inspector-sheet, .timeline-chrome, .timeline-chrome-more',
        )
      )
        return
      if (pinchRef.current.active) return
      if (e.pointerType === 'touch' && e.timeStamp < pinchRef.current.cooldownUntil) return
      panRef.current = {
        tracking: true,
        active: false,
        axis: 'pending',
        lastX: e.clientX,
        startX: e.clientX,
        startY: e.clientY,
        lastT: e.timeStamp,
        vx: 0,
        pointerType: e.pointerType,
      }
    }

    const flushPan = () => {
      panFlushRafRef.current = 0
      const delta = panDeltaRef.current
      panDeltaRef.current = 0
      if (delta !== 0) onPan(delta, hostSize.width)
    }

    const queuePan = (delta: number) => {
      panDeltaRef.current += delta
      if (!panFlushRafRef.current) {
        panFlushRafRef.current = requestAnimationFrame(flushPan)
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!panRef.current.tracking || pinchRef.current.active) return
      if (panRef.current.axis === 'y') return

      if (panRef.current.axis === 'pending') {
        const dx = e.clientX - panRef.current.startX
        const dy = e.clientY - panRef.current.startY
        const dist = Math.hypot(dx, dy)
        const deadzone =
          panRef.current.pointerType === 'touch' ? PAN_DEAD_ZONE_PX : MOUSE_PAN_DEAD_ZONE_PX
        if (dist < deadzone) return

        const lockX =
          panRef.current.pointerType !== 'touch' || Math.abs(dx) >= Math.abs(dy)
        panRef.current.axis = lockX ? 'x' : 'y'
        if (!lockX) return
        panRef.current.active = true
        panRef.current.lastX = e.clientX
        panRef.current.lastT = e.timeStamp
        try {
          el.setPointerCapture(e.pointerId)
        } catch {
          /* already released */
        }
        el.classList.add('is-panning')
        return
      }

      const delta = e.clientX - panRef.current.lastX
      const dt = e.timeStamp - panRef.current.lastT
      panRef.current.lastX = e.clientX
      if (dt > 0) {
        panRef.current.vx = panRef.current.vx * 0.72 + (delta / dt) * 0.28
        panRef.current.lastT = e.timeStamp
      }
      queuePan(delta)
    }

    const endPan = (e: PointerEvent) => {
      if (!panRef.current.tracking) return
      if (panFlushRafRef.current) {
        cancelAnimationFrame(panFlushRafRef.current)
        panFlushRafRef.current = 0
      }
      if (panDeltaRef.current !== 0) {
        onPan(panDeltaRef.current, hostSize.width)
        panDeltaRef.current = 0
      }
      const moved = Math.hypot(e.clientX - panRef.current.startX, e.clientY - panRef.current.startY)
      const axis = panRef.current.axis
      const pointerType = panRef.current.pointerType
      const velocity = panRef.current.vx
      const didPan = panRef.current.active && axis === 'x'
      panRef.current.tracking = false
      panRef.current.active = false
      panRef.current.axis = 'pending'
      el.classList.remove('is-panning')
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)

      if (
        (e.target as HTMLElement).closest(
          '.segment-pill-label-wrap, .segment-pill-label, .segment-external-label-wrap, .segment-label-actions, .segment-annotation-external, .segment-sub-annotation-wrap, .segment-detail-cluster-wrap, .segment-detail-cluster, .segment-detail-cluster-item, .segment-related-tooltip, .segment-overview-brief, .segment-inspector-sheet',
        )
      ) {
        return
      }

      if (didPan || moved > TAP_MOVE_CANCEL_PX) {
        lastTapRef.current = EMPTY_MULTI_TAP
        clearPendingSelect()
        if (didPan && pointerType === 'touch' && Math.abs(velocity) >= 0.55) {
          onStartPanInertia?.(velocity, hostSize.width)
        }
        return
      }

      const { x, y } = plotPoint(e.clientX, e.clientY)
      const { tapCount, next } = registerMultiTap(lastTapRef.current, x, y, Date.now(), {
        intervalMs: DOUBLE_TAP_MS,
        slopPx: DOUBLE_TAP_PX,
      })
      lastTapRef.current = next

      if (tapCount >= 3) {
        if (handleSegmentTripleTap(e.clientX, e.clientY)) {
          lastTapRef.current = EMPTY_MULTI_TAP
          return
        }
      }
      if (tapCount === 2) {
        clearPendingSelect()
        if (handleSegmentDoubleTap(e.clientX, e.clientY, e.shiftKey)) return
      }

      onDismissOverviewBriefs?.()
      scheduleSelectAt(e.clientX, e.clientY)
    }

    const onDoubleClick = (e: MouseEvent) => {
      if (
        (e.target as HTMLElement).closest(
          '.tier-label-btn, .tier-sidebar-toggle, .tier-lod-bands-toggle, .tier-filter-menu, .tier-lod-bands-menu, .timeline-nav-dock',
        )
      ) {
        return
      }
      e.preventDefault()
      if (Date.now() - pointerDoubleHandledAtRef.current < 500) return
      clearPendingSelect()
      lastTapRef.current = EMPTY_MULTI_TAP
      handleSegmentDoubleTap(e.clientX, e.clientY, e.shiftKey)
    }

    const touchDistance = (touches: TouchList) => {
      if (touches.length < 2) return 0
      const dx = touches[0].clientX - touches[1].clientX
      const dy = touches[0].clientY - touches[1].clientY
      return Math.hypot(dx, dy)
    }

    const touchCenterX = (touches: TouchList, rect: DOMRect) => {
      if (touches.length < 2) return rect.width / 2
      return (touches[0].clientX + touches[1].clientX) / 2 - rect.left
    }

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pinchRef.current = {
          active: true,
          dist: touchDistance(e.touches),
          cooldownUntil: pinchRef.current.cooldownUntil,
        }
        panRef.current.tracking = false
        panRef.current.active = false
        panRef.current.axis = 'pending'
        el.classList.remove('is-panning')
        clearPendingSelect()
        e.preventDefault()
      }
    }

    const onTouchMove = (e: TouchEvent) => {
      if (!pinchRef.current.active || e.touches.length < 2) return
      e.preventDefault()
      const dist = touchDistance(e.touches)
      if (pinchRef.current.dist <= 0 || dist <= 0) {
        pinchRef.current.dist = dist
        return
      }
      if (Math.abs(dist - pinchRef.current.dist) < PINCH_MIN_DELTA_PX) return
      const rect = el.getBoundingClientRect()
      const cx = touchCenterX(e.touches, rect)
      const raw = pinchRef.current.dist / dist
      const factor = 1 + (raw - 1) * PINCH_DAMP
      onPinchZoomAt(cx, rect.width, factor)
      pinchRef.current.dist = dist
    }

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2 && pinchRef.current.active) {
        pinchRef.current = {
          active: false,
          dist: 0,
          cooldownUntil: e.timeStamp + PINCH_PAN_COOLDOWN_MS,
        }
        panRef.current.tracking = false
        panRef.current.active = false
        panRef.current.axis = 'pending'
        el.classList.remove('is-panning')
      }
    }

    const canScrollVertically = () => scrollEl.scrollHeight > scrollEl.clientHeight + 2

    const onWheel = (e: WheelEvent) => {
      if (
        (e.target as HTMLElement).closest(
          '.tier-label-btn, .tier-sidebar-toggle, .tier-lod-bands-toggle, .tier-filter-menu, .tier-lod-bands-menu, .timeline-nav-dock',
        )
      )
        return

      const absX = Math.abs(e.deltaX)
      const absY = Math.abs(e.deltaY)

      // Horizontal scroll / trackpad swipe → pan (never zoom)
      if (absX > absY && absX > 0.5) {
        e.preventDefault()
        queuePan(e.deltaX)
        return
      }

      // Vertical scroll when plot overflows → native scroll
      if (canScrollVertically() && absY > 0.5 && !e.shiftKey) {
        return
      }

      // Vertical wheel only → zoom snap steps
      if (absY > 0.5) {
        e.preventDefault()
        const rect = el.getBoundingClientRect()
        const x = e.clientX - rect.left
        onZoomAt(x, rect.width, e.deltaY)
      }
    }

    el.addEventListener('pointerdown', onPointerDown)
    el.addEventListener('pointermove', onPointerMove)
    el.addEventListener('pointerup', endPan)
    el.addEventListener('pointercancel', endPan)
    window.addEventListener('pointerup', endPan)
    window.addEventListener('pointercancel', endPan)
    el.addEventListener('dblclick', onDoubleClick)
    el.addEventListener('touchstart', onTouchStart, { passive: false })
    el.addEventListener('touchmove', onTouchMove, { passive: false })
    el.addEventListener('touchend', onTouchEnd)
    el.addEventListener('touchcancel', onTouchEnd)
    scrollEl.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      clearPendingSelect()
      if (panFlushRafRef.current) cancelAnimationFrame(panFlushRafRef.current)
      panFlushRafRef.current = 0
      el.removeEventListener('pointerdown', onPointerDown)
      el.removeEventListener('pointermove', onPointerMove)
      el.removeEventListener('pointerup', endPan)
      el.removeEventListener('pointercancel', endPan)
      window.removeEventListener('pointerup', endPan)
      window.removeEventListener('pointercancel', endPan)
      el.removeEventListener('dblclick', onDoubleClick)
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
      el.removeEventListener('touchend', onTouchEnd)
      el.removeEventListener('touchcancel', onTouchEnd)
      scrollEl.removeEventListener('wheel', onWheel)
    }
  }, [
    onPan,
    onStartPanInertia,
    onCancelPanInertia,
    onZoomAt,
    onPinchZoomAt,
    onSelectSegment,
    onExpandSegment,
    onRequestWikipediaConfirm,
    onZoomToSegment,
    zoomSegmentInView,
    onExpandCollection,
    onDismissOverviewBriefs,
    expandedNodeId,
    hostSize.width,
    layout,
    viewport,
    scaleMode,
    labelWidth,
  ])

  return (
    <div className="timeline-canvas-host">
      <div ref={hostRef} className="timeline-plot-stack">
        <canvas ref={canvasRef} className="timeline-plot-canvas" aria-label="Timeline visualization" />
        <div
          ref={scrollRef}
          className={`timeline-plot-scroll${hasSegments ? ' has-segments' : ''}`}
        >
          <div
            ref={plotRef}
            className="timeline-plot"
            style={{
              height: contentHeight,
              minHeight: hasSegments ? '100%' : undefined,
            }}
          >
          <TierLabelColumn
            bands={layout.bands}
            sidebarCollapsed={sidebarCollapsed}
            filters={tierFilters}
            tierLabelMap={tierLabelMap}
            lodBands={lodBands}
            displayTiers={displayTiers}
            onToggleSidebar={onToggleSidebar}
            onCycleTier={onCycleTier}
            onSoloTier={onSoloTier}
            onToggleFilter={onToggleTierFilter}
            onResetTierFilters={onResetTierFilters}
            onRevealLodBand={onRevealLodBand}
            rowLayoutMode={rowLayoutMode}
            onRowLayoutModeChange={onRowLayoutModeChange}
            annotationsVisible={annotationsVisible}
            onToggleAnnotationsVisible={onToggleAnnotationsVisible ?? (() => {})}
            tierAccentHues={tierAccentHues}
            onTierAccentHueChange={onTierAccentHueChange}
            onResetTierAccentHue={onResetTierAccentHue}
          />
          {annotationsVisible ? (
            <>
              <CollectionGroupHeaders headers={collectionGroupHeaders} />
              <SegmentRelationFlows
                layout={layout}
                viewport={viewport}
                scaleMode={scaleMode}
                plotWidth={hostSize.width}
                tierLabelWidth={labelWidth}
                selectedNodeId={selectedNodeId}
                expandedNodeId={expandedNodeId}
                collectionSourceId={collectionSourceId}
              />
              <SegmentAnnotations
              layout={layout}
              viewport={viewport}
              scaleMode={scaleMode}
              plotWidth={hostSize.width}
              tierLabelWidth={labelWidth}
              selectedNodeId={selectedNodeId}
              expandedNodeId={expandedNodeId}
              activeThemeId={activeThemeId}
              onSelectSegment={(nodeId) => {
                const node = resolveSegmentNode(nodeId)
                if (node) onSelectSegment(node)
              }}
              onExpandSegment={expandFromLabel}
              onExpandCollection={expandCollectionFromLabel}
              onRequestDetailWikipedia={onRequestDetailWikipedia}
              onHighlightRevealHeightChange={setHighlightRevealHeight}
              onRequestWikipediaOverview={
                onRequestWikipediaOverview
                  ? (nodeId, anchor) => {
                      const node = resolveSegmentNode(nodeId)
                      if (node) onRequestWikipediaOverview(node, anchor)
                    }
                  : undefined
              }
              onZoomToSegment={
                onZoomToSegment
                  ? (nodeId) => {
                      const node = resolveSegmentNode(nodeId)
                      if (node) zoomSegmentInView(node)
                    }
                  : undefined
              }
              onOpenSocialStory={
                onOpenSocialStory
                  ? (nodeId) => {
                      const node = resolveSegmentNode(nodeId)
                      if (node) onOpenSocialStory(node)
                    }
                  : undefined
              }
              collectionSourceId={collectionSourceId}
              themeAnchorIds={themeAnchorIds}
              subSegmentRevealKey={subSegmentRevealKey}
              expandedDetails={expandedDetails}
              loadingDetailsParentId={loadingDetailsParentId}
              compactUi={compactUi}
            />
            </>
          ) : null}
          <SegmentThumbnails
            layout={layout}
            viewport={viewport}
            scaleMode={scaleMode}
            plotWidth={hostSize.width}
            tierLabelWidth={labelWidth}
            expandedNodeId={expandedNodeId}
            nodes={nodes}
          />
          {!compactUi && onDismissOverviewBrief && onOpenOverviewDetails ? (
            <SegmentOverviewBriefs
              briefs={overviewBriefs}
              onDismiss={onDismissOverviewBrief}
              onMoreDetails={onOpenOverviewDetails}
            />
          ) : null}
          <TimeframeFocusVeil
            segment={personalSegment}
            viewport={viewport}
            scaleMode={scaleMode}
            plotWidth={hostSize.width}
            theme={theme}
          />
          {emptyHint ? <p className="timeline-empty">{emptyHint}</p> : null}
        </div>
        </div>
      </div>
      <div className="timeline-axis-bar-wrap">
        <TimelineYearBubble visible={subYearZoom} viewport={viewport} />
        <TimelineAxisBar
          width={hostSize.width}
          viewport={viewport}
          scaleMode={scaleMode}
          theme={theme}
        />
      </div>
    </div>
  )
}
