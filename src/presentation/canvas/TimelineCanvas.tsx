import { useEffect, useMemo, useRef, useState } from 'react'
import type { SegmentDetailEvent } from '../../data/segmentDetails'
import type { TimeWindow } from '../../data/types/timeWindow'
import type { LodTier, TimelineNode, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import type { Theme } from '../../state/hooks/useTheme'
import type { TierFilterState } from '../../state/tierFilters'
import type { TierExpansionMode } from '../../state/tierExpansion'
import { tierLabelWidth } from '../../state/tierSidebar'
import { SegmentAnnotations } from '../components/SegmentAnnotations'
import { SegmentThumbnails } from '../components/SegmentThumbnails'
import { segmentParentId } from '../../data/segmentDetails'
import { TierLabelColumn } from '../components/TierLabelColumn'
import { TimelineAxisBar } from './TimelineAxisBar'
import { drawTimelineGrid, drawTimelineNodes } from './drawGrid'
import { hitTestSegment } from './segmentHitTest'
import { layoutTimeline } from './tierLayout'

const DOUBLE_TAP_MS = 400
const DOUBLE_TAP_PX = 28
const TAP_MOVE_CANCEL_PX = 8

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
  onToggleTierFilter: (tier: LodTier, filterId: string) => void
  onResetTierFilters: (tier: LodTier) => void
  onPan: (deltaPx: number, width: number) => void
  onZoomAt: (x: number, width: number, wheelDelta: number) => void
  selectedNodeId: string | null
  expandedNodeId: string | null
  expandedDetails: SegmentDetailEvent[]
  timeWindow: TimeWindow | null
  onSelectSegment: (node: TimelineNode | null) => void
  onExpandSegment: (node: TimelineNode) => void
  onRequestWikipediaLink: (node: TimelineNode) => void
  wikipediaOfferParentId: string | null
  wikipediaUrl: string | null
  onDismissWikipediaOffer: () => void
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
  onToggleTierFilter,
  onResetTierFilters,
  onPan,
  onZoomAt,
  selectedNodeId,
  expandedNodeId,
  expandedDetails,
  timeWindow,
  onSelectSegment,
  onExpandSegment,
  onRequestWikipediaLink,
  wikipediaOfferParentId,
  wikipediaUrl,
  onDismissWikipediaOffer,
}: TimelineCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const panRef = useRef<{ active: boolean; lastX: number; startX: number }>({
    active: false,
    lastX: 0,
    startX: 0,
  })
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null)
  const pendingSelectRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastExpandAtRef = useRef(0)
  const [hostSize, setHostSize] = useState({ width: 0, height: 0 })
  const labelWidth = tierLabelWidth(sidebarCollapsed)

  const layout = useMemo(
    () =>
      layoutTimeline(nodes, expansion, {
        expandedNodeId,
        selectedNodeId,
        expandedDetails,
      }),
    [nodes, expansion, expandedNodeId, selectedNodeId, expandedDetails],
  )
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

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || hostSize.width <= 0 || contentHeight <= 0) return

    const paint = () => {
      const dpr = window.devicePixelRatio || 1
      const width = hostSize.width
      const height = contentHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const base = {
        ctx,
        width,
        height,
        dpr,
        viewport,
        scaleMode,
        plotHeight: layout.plotHeight,
        gridHeight: contentHeight,
        theme,
      }
      ctx.clearRect(0, 0, width, height)
      drawTimelineGrid(base)
      drawTimelineNodes(base, layout, { expandedNodeId, timeWindow })
    }

    paint()
  }, [nodes, viewport, scaleMode, expansion, layout, hostSize.width, contentHeight, theme, expandedNodeId, timeWindow])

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
      return hitTestSegment(x, y, layout, viewport, scaleMode, width)
    }

    const expandSegmentAt = (clientX: number, clientY: number) => {
      const now = Date.now()
      if (now - lastExpandAtRef.current < 450) return true
      const node = segmentAt(clientX, clientY)
      if (!node) return false
      lastExpandAtRef.current = now
      clearPendingSelect()
      const parentKey = segmentParentId(node)
      if (expandedNodeId && expandedNodeId === parentKey) {
        onRequestWikipediaLink(node)
        return true
      }
      onExpandSegment(node)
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
      const target = e.target as HTMLElement
      if (
        target.closest(
          '.tier-label-btn, .tier-sidebar-toggle, .tier-filter-menu, .timeline-nav-dock',
        )
      )
        return
      panRef.current = { active: true, lastX: e.clientX, startX: e.clientX }
      el.setPointerCapture(e.pointerId)
      el.classList.add('is-panning')
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!panRef.current.active) return
      const delta = e.clientX - panRef.current.lastX
      panRef.current.lastX = e.clientX
      onPan(delta, hostSize.width)
    }

    const endPan = (e: PointerEvent) => {
      if (!panRef.current.active) return
      const moved = Math.abs(e.clientX - panRef.current.startX)
      panRef.current.active = false
      el.classList.remove('is-panning')
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)

      if (moved > TAP_MOVE_CANCEL_PX) {
        lastTapRef.current = null
        clearPendingSelect()
        return
      }

      const now = Date.now()
      const last = lastTapRef.current
      const { x, y } = plotPoint(e.clientX, e.clientY)
      if (
        last &&
        now - last.time < DOUBLE_TAP_MS &&
        Math.hypot(x - last.x, y - last.y) < DOUBLE_TAP_PX
      ) {
        lastTapRef.current = null
        if (expandSegmentAt(e.clientX, e.clientY)) return
      }
      lastTapRef.current = { time: now, x, y }
      scheduleSelectAt(e.clientX, e.clientY)
    }

    const onDoubleClick = (e: MouseEvent) => {
      if (
        (e.target as HTMLElement).closest(
          '.tier-label-btn, .tier-sidebar-toggle, .tier-filter-menu, .timeline-nav-dock',
        )
      ) {
        return
      }
      e.preventDefault()
      lastTapRef.current = null
      expandSegmentAt(e.clientX, e.clientY)
    }

    const canScrollVertically = () => scrollEl.scrollHeight > scrollEl.clientHeight + 2

    const onWheel = (e: WheelEvent) => {
      if (
        (e.target as HTMLElement).closest(
          '.tier-label-btn, .tier-sidebar-toggle, .tier-filter-menu, .timeline-nav-dock',
        )
      )
        return

      const absX = Math.abs(e.deltaX)
      const absY = Math.abs(e.deltaY)

      // Horizontal scroll / trackpad swipe → pan (never zoom)
      if (absX > absY && absX > 0.5) {
        e.preventDefault()
        onPan(e.deltaX, hostSize.width)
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
    el.addEventListener('dblclick', onDoubleClick)
    scrollEl.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      clearPendingSelect()
      el.removeEventListener('pointerdown', onPointerDown)
      el.removeEventListener('pointermove', onPointerMove)
      el.removeEventListener('pointerup', endPan)
      el.removeEventListener('pointercancel', endPan)
      el.removeEventListener('dblclick', onDoubleClick)
      scrollEl.removeEventListener('wheel', onWheel)
    }
  }, [
    onPan,
    onZoomAt,
    onSelectSegment,
    onExpandSegment,
    onRequestWikipediaLink,
    expandedNodeId,
    hostSize.width,
    layout,
    viewport,
    scaleMode,
  ])

  return (
    <div ref={hostRef} className="timeline-canvas-host">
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
          title="Drag to pan · click to select · double-click to expand · double-click again for Wikipedia link"
        >
          <canvas ref={canvasRef} aria-label="Timeline visualization" />
          <TierLabelColumn
            bands={layout.bands}
            sidebarCollapsed={sidebarCollapsed}
            filters={tierFilters}
            onToggleSidebar={onToggleSidebar}
            onCycleTier={onCycleTier}
            onToggleFilter={onToggleTierFilter}
            onResetTierFilters={onResetTierFilters}
          />
          <SegmentAnnotations
            layout={layout}
            viewport={viewport}
            scaleMode={scaleMode}
            plotWidth={hostSize.width}
            tierLabelWidth={labelWidth}
            selectedNodeId={selectedNodeId}
            expandedNodeId={expandedNodeId}
            wikipediaOfferParentId={wikipediaOfferParentId}
            wikipediaUrl={wikipediaUrl}
            onDismissWikipediaOffer={onDismissWikipediaOffer}
          />
          <SegmentThumbnails
            layout={layout}
            viewport={viewport}
            scaleMode={scaleMode}
            plotWidth={hostSize.width}
            tierLabelWidth={labelWidth}
            expandedNodeId={expandedNodeId}
            nodes={nodes}
          />
          {emptyHint ? <p className="timeline-empty">{emptyHint}</p> : null}
        </div>
      </div>
      <div className="timeline-axis-bar-wrap">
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
