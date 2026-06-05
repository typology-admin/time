import { useMemo, type CSSProperties } from 'react'
import type { PersonalSegment } from '../../data/types/personalSegment'
import type { TimeScaleMode, ViewportBounds } from '../../data/types/timeline'
import type { Theme } from '../../state/hooks/useTheme'
import { DEFAULT_TIMEFRAME_LABEL, personalSegmentBandPx } from '../../state/personalSegment'

export interface TimeframeFocusOverlayProps {
  segment: PersonalSegment | null
  viewport: ViewportBounds
  scaleMode: TimeScaleMode
  plotWidth: number
  theme: Theme
}

/** Blur/dim outside the band — above floating labels; spotlight is drawn on canvas under bars. */
export function TimeframeFocusVeil({
  segment,
  viewport,
  scaleMode,
  plotWidth,
  theme,
}: TimeframeFocusOverlayProps) {
  const band = useMemo(() => {
    if (!segment || segment.enabled === false) return null
    return personalSegmentBandPx(segment, viewport, scaleMode, plotWidth)
  }, [segment, viewport, scaleMode, plotWidth])

  if (!band || !segment) return null

  const { left, right, fadePx } = band
  const width = right - left
  const label = (segment.label ?? DEFAULT_TIMEFRAME_LABEL).trim()

  const style = {
    '--tf-left': `${left}px`,
    '--tf-right': `${right}px`,
    '--tf-fade': `${fadePx}px`,
  } as CSSProperties

  return (
    <div
      className={`timeline-timeframe-focus timeline-timeframe-focus--veil timeline-timeframe-focus--${theme}`}
      aria-hidden
      style={style}
    >
      <div className="timeline-timeframe-focus-veil-blur" aria-hidden />
      <div className="timeline-timeframe-focus-veil-tint" aria-hidden />
      {label && width > 48 ? (
        <span className="timeline-timeframe-focus-label" style={{ left, width }}>
          {label}
        </span>
      ) : null}
    </div>
  )
}
