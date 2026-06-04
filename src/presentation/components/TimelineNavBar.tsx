import type { TimeWindow } from '../../data/types/timeWindow'
import { TimeWindowControls } from './TimeWindowControls'

export interface TimelineNavBarProps {
  hideTitle?: boolean
  timeWindowOpen?: boolean
  onToggleTimeWindow?: () => void
  timeWindow?: TimeWindow | null
  viewportMin?: number
  viewportMax?: number
  onApplyTimeWindow?: (window: TimeWindow) => void
  onClearTimeWindow?: () => void
  onJumpToNow: () => void
  onJumpToYear0: () => void
  onZoomOutFull: () => void
  onZoomIn: () => void
  onZoomOut: () => void
}

export const TIP_PAN_ZOOM =
  'Drag to pan · scroll to zoom · double-click a segment to expand · double-click again for a Wikipedia link'

export function TimelineNavBar({
  hideTitle = false,
  timeWindowOpen = false,
  onToggleTimeWindow,
  timeWindow = null,
  viewportMin = 0,
  viewportMax = 2026,
  onApplyTimeWindow,
  onClearTimeWindow,
  onJumpToNow,
  onJumpToYear0,
  onZoomOutFull,
  onZoomIn,
  onZoomOut,
}: TimelineNavBarProps) {
  return (
    <nav className="timeline-nav" aria-label="Timeline navigation">
      {hideTitle ? null : <p className="timeline-nav-title">Navigate time</p>}
      {timeWindowOpen && onApplyTimeWindow && onClearTimeWindow ? (
        <TimeWindowControls
          timeWindow={timeWindow}
          viewportMin={viewportMin}
          viewportMax={viewportMax}
          onApply={onApplyTimeWindow}
          onClear={onClearTimeWindow}
        />
      ) : null}
      {onToggleTimeWindow ? (
        <button
          type="button"
          className={`timeline-nav-btn timeline-nav-btn--window${timeWindowOpen ? ' is-active' : ''}${timeWindow ? ' has-value' : ''}`}
          onClick={onToggleTimeWindow}
          title="Highlight a year range on the timeline"
          aria-expanded={timeWindowOpen}
        >
          Time window
        </button>
      ) : null}
      <div className="timeline-nav-actions">
        <button
          type="button"
          className="timeline-nav-btn timeline-nav-btn--deep"
          onClick={onZoomOutFull}
          title="Zoom out to billions scale (full deep time)"
        >
          Deep time
        </button>
        <button
          type="button"
          className="timeline-nav-btn timeline-nav-btn--center"
          onClick={onJumpToYear0}
          title="Center the view on year 0 (CE/BCE origin)"
        >
          Year 0
        </button>
        <div className="timeline-nav-actions-end">
          <button
            type="button"
            className="timeline-nav-btn timeline-nav-btn--primary"
            onClick={onJumpToNow}
            title="Center the view on the present (2026)"
          >
            Now
          </button>
          <button
            type="button"
            className="timeline-nav-btn timeline-nav-btn--icon"
            onClick={onZoomOut}
            title="Zoom out one scale step (e.g. years → tens)"
            aria-label="Zoom out one scale"
          >
            −
          </button>
          <button
            type="button"
            className="timeline-nav-btn timeline-nav-btn--icon"
            onClick={onZoomIn}
            title="Zoom in one scale step (e.g. tens → years)"
            aria-label="Zoom in one scale"
          >
            +
          </button>
        </div>
      </div>
    </nav>
  )
}

export function NavHelpButton() {
  return (
    <button
      type="button"
      className="timeline-nav-help"
      title={TIP_PAN_ZOOM}
      aria-label={TIP_PAN_ZOOM}
    >
      ?
    </button>
  )
}
