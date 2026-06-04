import { useEffect, useRef } from 'react'
import type { TimeScaleMode, ViewportBounds } from '../../data/types/timeline'
import type { Theme } from '../../state/hooks/useTheme'
import { AXIS_HEIGHT, drawTimelineAxis } from './drawGrid'

export interface TimelineAxisBarProps {
  width: number
  viewport: ViewportBounds
  scaleMode: TimeScaleMode
  theme: Theme
}

/** Sticky year scale along the bottom of the viewport (above the nav dock). */
export function TimelineAxisBar({ width, viewport, scaleMode, theme }: TimelineAxisBarProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || width <= 0) return

    const paint = () => {
      const dpr = window.devicePixelRatio || 1
      const height = AXIS_HEIGHT
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)
      drawTimelineAxis({ ctx, width, height, viewport, scaleMode, theme })
    }

    paint()
  }, [width, viewport, scaleMode, theme])

  return (
    <div className="timeline-axis-bar" style={{ height: AXIS_HEIGHT }}>
      <canvas ref={canvasRef} aria-label="Timeline year scale" />
    </div>
  )
}
