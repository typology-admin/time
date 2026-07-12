import { formatYearPlain } from '../../state/formatYear'
import { viewportContextYear } from '../../state/effectiveNodeTime'

export interface TimelineYearBubbleProps {
  visible: boolean
  viewport: { timeMin: number; timeMax: number }
}

/** Floating year label for month/week/day zoom when axis ticks omit the year. */
export function TimelineYearBubble({ visible, viewport }: TimelineYearBubbleProps) {
  if (!visible) return null
  const year = viewportContextYear(viewport)
  return (
    <div className="timeline-year-bubble" aria-label={`Year ${year}`}>
      {formatYearPlain(year)}
    </div>
  )
}
