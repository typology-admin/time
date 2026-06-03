import { useEffect, useMemo, useRef, useState } from 'react'
import type { SegmentDetailEvent } from '../../data/segmentDetails'
import type { LodTier, TimelineNode, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import type { Theme } from '../../state/hooks/useTheme'
import type { TierExpansionMode } from '../../state/tierExpansion'
import { SegmentAnnotations } from '../components/SegmentAnnotations'
import { TierLabelColumn } from '../components/TierLabelColumn'
import { TimelineNavBar } from '../components/TimelineNavBar'
import { drawTimelineGrid, drawTimelineNodes, AXIS_HEIGHT } from './drawGrid'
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
  emptyHint?: string | null
  onCycleTier: (tier: LodTier) => void
  onPan: (deltaPx: number, width: number) => void
  onZoomAt: (x: number, width: number, wheelDelta: number) => void
  selectedNodeId: string | null
  expandedNodeId: string | null
  expandedDetails: SegmentDetailEvent[]
  onSelectSegment: (node: TimelineNode | null) => void
  onExpandSegment: (node: TimelineNode) => void
  onJumpToNow: () => void
  onJumpToYear0: () => void
  onZoomOutFull: () => void
  onZoomIn: () => void
  onZoomOut: () => void
}

export function TimelineCanvas({
  theme,
  nodes,
  viewport,
  scaleMode,
  expansion,
  emptyHint,
  onCycleTier,
  onPan,
  onZoomAt,
  selectedNodeId,
  expandedNodeId,
  expandedDetails,
  onSelectSegment,
  onExpandSegment,
  onJumpToNow,
  onJumpToYear0,
  onZoomOutFull,
  onZoomIn,
  onZoomOut,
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

  const [navHover, setNavHover] = useState(false)

  const layout = useMemo(
    () =>
      layoutTimeline(nodes, expansion, {
        expandedNodeId,
        selectedNodeId,
        expandedDetails,
      }),
    [nodes, expansion, expandedNodeId, selectedNodeId, expandedDetails],
  )
  const plotContentHeight = layout.plotHeight + AXIS_HEIGHT
  const contentHeight =
    hostSize.height > 0 ? Math.max(plotContentHeight, hostSize.height) : plotContentHeight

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
        theme,
      }
      ctx.clearRect(0, 0, width, height)
      drawTimelineGrid(base)
      drawTimelineNodes(base, layout)
    }

    paint()
  }, [nodes, viewport, scaleMode, expansion, layout, hostSize.width, contentHeight, theme])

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
      if (target.closest('.tier-label-btn, .timeline-nav, .timeline-bottom-zone')) return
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
      if ((e.target as HTMLElement).closest('.tier-label-btn, .timeline-nav, .timeline-bottom-zone')) {
        return
      }
      e.preventDefault()
      lastTapRef.current = null
      expandSegmentAt(e.clientX, e.clientY)
    }

    const canScrollVertically = () => scrollEl.scrollHeight > scrollEl.clientHeight + 2

    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest('.tier-label-btn, .timeline-nav')) return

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
    hostSize.width,
    layout,
    viewport,
    scaleMode,
  ])

  return (
    <div ref={hostRef} className="timeline-canvas-host">
      <div ref={scrollRef} className="timeline-plot-scroll">
        <div
          ref={plotRef}
          className="timeline-plot"
          style={{ height: contentHeight, minHeight: '100%' }}
          title="Drag to pan · click a segment to highlight · double-click to expand details"
        >
          <canvas ref={canvasRef} aria-label="Timeline visualization" />
          <TierLabelColumn bands={layout.bands} onCycleTier={onCycleTier} />
          <SegmentAnnotations
            layout={layout}
            viewport={viewport}
            scaleMode={scaleMode}
            plotWidth={hostSize.width}
            selectedNodeId={selectedNodeId}
          />
          {emptyHint ? <p className="timeline-empty">{emptyHint}</p> : null}
        </div>
      </div>
      <div
        className="timeline-bottom-zone"
        aria-label="Show timeline navigation"
        title="Hover for timeline controls"
        onMouseEnter={() => setNavHover(true)}
        onMouseLeave={() => setNavHover(false)}
      />
      <div
        className={`timeline-nav-overlay${navHover ? ' is-visible' : ''}`}
        onMouseEnter={() => setNavHover(true)}
        onMouseLeave={() => setNavHover(false)}
      >
        <div className="timeline-nav-backdrop" aria-hidden />
        <div className="timeline-nav-modal">
          <TimelineNavBar
            onJumpToNow={onJumpToNow}
            onJumpToYear0={onJumpToYear0}
            onZoomOutFull={onZoomOutFull}
            onZoomIn={onZoomIn}
            onZoomOut={onZoomOut}
          />
        </div>
      </div>
    </div>
  )
}
