import { useEffect, useRef } from 'react'
import type { TimelineNode, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import { drawTimelineGrid, drawTimelineNodes } from './drawGrid'

export interface TimelineCanvasProps {
  nodes: TimelineNode[]
  viewport: ViewportBounds
  scaleMode: TimeScaleMode
  emptyHint?: string | null
  onPan: (deltaPx: number, width: number) => void
  onZoomAt: (x: number, width: number, wheelDelta: number) => void
}

export function TimelineCanvas({
  nodes,
  viewport,
  scaleMode,
  emptyHint,
  onPan,
  onZoomAt,
}: TimelineCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const panRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 })

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const paint = () => {
      const dpr = window.devicePixelRatio || 1
      const { width, height } = container.getBoundingClientRect()
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const base = { ctx, width, height, dpr, viewport, scaleMode }
      ctx.clearRect(0, 0, width, height)
      drawTimelineGrid(base)
      drawTimelineNodes(base, nodes)
    }

    const ro = new ResizeObserver(paint)
    ro.observe(container)
    paint()
    return () => ro.disconnect()
  }, [nodes, viewport, scaleMode])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      panRef.current = { active: true, lastX: e.clientX }
      el.setPointerCapture(e.pointerId)
      el.classList.add('is-panning')
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!panRef.current.active) return
      const delta = e.clientX - panRef.current.lastX
      panRef.current.lastX = e.clientX
      const width = el.getBoundingClientRect().width
      onPan(delta, width)
    }

    const endPan = (e: PointerEvent) => {
      if (!panRef.current.active) return
      panRef.current.active = false
      el.classList.remove('is-panning')
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const x = e.clientX - rect.left
      onZoomAt(x, rect.width, e.deltaY)
    }

    el.addEventListener('pointerdown', onPointerDown)
    el.addEventListener('pointermove', onPointerMove)
    el.addEventListener('pointerup', endPan)
    el.addEventListener('pointercancel', endPan)
    el.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      el.removeEventListener('pointerdown', onPointerDown)
      el.removeEventListener('pointermove', onPointerMove)
      el.removeEventListener('pointerup', endPan)
      el.removeEventListener('pointercancel', endPan)
      el.removeEventListener('wheel', onWheel)
    }
  }, [onPan, onZoomAt])

  return (
    <div ref={containerRef} className="timeline-canvas-host">
      <canvas ref={canvasRef} aria-label="Timeline visualization" />
      {emptyHint ? <p className="timeline-empty">{emptyHint}</p> : null}
    </div>
  )
}
