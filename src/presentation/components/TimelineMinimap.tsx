import { useEffect, useRef, useState } from 'react'
import type { TimelineNode, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import { yearToX, xToYear } from '../../state/timeAxis'
import { DEEP_TIME_MIN } from '../../state/lod/zoomToLod'
import { presentFractionalYear } from '../../state/presentTime'

export interface TimelineMinimapProps {
  nodes: TimelineNode[]
  viewport: ViewportBounds
  onPanTo: (year: number) => void
}

// A fixed viewport representing the entire deep time range on a log scale
const fullViewport: ViewportBounds = { timeMin: DEEP_TIME_MIN, timeMax: presentFractionalYear() }
const fullScaleMode: TimeScaleMode = 'log'

export function TimelineMinimap({ nodes, viewport, onPanTo }: TimelineMinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const ro = new ResizeObserver((entries) => {
      if (entries[0]) {
        setWidth(entries[0].contentRect.width)
      }
    })
    ro.observe(container)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || width <= 0) return
    const dpr = window.devicePixelRatio || 1
    const height = 24
    canvas.width = width * dpr
    canvas.height = height * dpr
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, width, height)

    // Compute density heatmap
    // Simple binning: 1 bin per 2 pixels
    const numBins = Math.ceil(width / 2)
    const bins = new Float32Array(numBins)

    let maxDensity = 0
    for (const node of nodes) {
      // Find x position for node in full viewport
      const x = Math.max(0, Math.min(width, yearToX(node.time_start, fullViewport, width, fullScaleMode)))
      const binIdx = Math.floor(x / 2)
      if (binIdx >= 0 && binIdx < numBins) {
        bins[binIdx] += 1
        if (bins[binIdx] > maxDensity) maxDensity = bins[binIdx]
      }
    }

    // Draw heatmap
    if (maxDensity > 0) {
      const isDark = document.documentElement.classList.contains('theme-dark')
      // Map density to opacity
      ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)'

      for (let i = 0; i < numBins; i++) {
        if (bins[i] > 0) {
          // opacity relative to log of density, to make sparse regions visible
          const intensity = Math.log1p(bins[i]) / Math.log1p(maxDensity)
          // Draw a small bar from the bottom up
          const barH = Math.max(2, height * intensity * 0.8)
          
          ctx.globalAlpha = intensity * 0.8 + 0.1
          ctx.fillRect(i * 2, height - barH, 1.5, barH)
        }
      }
      ctx.globalAlpha = 1.0
    }
  }, [width, nodes])

  // Viewport indicator coordinates
  let indX0 = 0
  let indX1 = 0
  if (width > 0) {
    indX0 = yearToX(viewport.timeMin, fullViewport, width, fullScaleMode)
    indX1 = yearToX(viewport.timeMax, fullViewport, width, fullScaleMode)
  }
  const indLeft = Math.max(0, indX0)
  const indWidth = Math.max(4, Math.min(width - indLeft, indX1 - indX0))

  const handlePointerDown = (e: React.PointerEvent) => {
    const container = containerRef.current
    if (!container) return
    const rect = container.getBoundingClientRect()
    
    // Convert click x to year in the full viewport
    const clickX = e.clientX - rect.left
    const targetYear = xToYear(clickX, fullViewport, width, fullScaleMode)
    
    onPanTo(targetYear)

    // Add dragging support by capturing pointer
    const handlePointerMove = (ev: PointerEvent) => {
      const x = ev.clientX - rect.left
      const year = xToYear(x, fullViewport, width, fullScaleMode)
      onPanTo(year)
    }

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
  }

  return (
    <div 
      className="timeline-minimap" 
      ref={containerRef}
      onPointerDown={handlePointerDown}
    >
      <canvas 
        ref={canvasRef} 
        className="timeline-minimap-canvas"
      />
      {width > 0 && (
        <div
          className="timeline-minimap-indicator"
          style={{
            left: indLeft,
            width: indWidth,
          }}
        />
      )}
    </div>
  )
}
