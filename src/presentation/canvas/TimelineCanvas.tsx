import { useEffect, useRef } from 'react'
import type { TimelineNode, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import { drawTimelineGrid, drawTimelineNodes } from './drawGrid'

export interface TimelineCanvasProps {
  nodes: TimelineNode[]
  viewport: ViewportBounds
  scaleMode: TimeScaleMode
}

export function TimelineCanvas({ nodes, viewport, scaleMode }: TimelineCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const ro = new ResizeObserver(() => {
      const dpr = window.devicePixelRatio || 1
      const { width, height } = container.getBoundingClientRect()
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const base: Parameters<typeof drawTimelineGrid>[0] = {
        ctx,
        width,
        height,
        dpr,
        viewport,
        scaleMode,
      }
      ctx.clearRect(0, 0, width, height)
      drawTimelineGrid(base)
      drawTimelineNodes(base, nodes)
    })

    ro.observe(container)
    return () => ro.disconnect()
  }, [nodes, viewport, scaleMode])

  return (
    <div ref={containerRef} className="timeline-canvas-host">
      <canvas ref={canvasRef} aria-label="Timeline visualization" />
    </div>
  )
}
