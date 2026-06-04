import type { PersonalSegment } from '../../data/types/personalSegment'
import { PersonalSegmentControls } from './PersonalSegmentControls'
import { NavIconButton } from './NavIconButton'

export interface TimelineNavBarProps {
  hideTitle?: boolean
  rangesPanelOpen?: boolean
  personalSegment?: PersonalSegment | null
  onApplyPersonalSegment?: (segment: PersonalSegment) => void
  onClearPersonalSegment?: () => void
  onZoomToPersonalSegment?: (segment: PersonalSegment) => void
  onSharePersonalSegment?: (segment: PersonalSegment) => void
  onJumpToNow: () => void
  onJumpToYear0: () => void
  onZoomOutFull: () => void
  onZoomIn: () => void
  onZoomOut: () => void
}

export function TimelineNavBar({
  hideTitle = false,
  rangesPanelOpen = false,
  personalSegment = null,
  onApplyPersonalSegment,
  onClearPersonalSegment,
  onZoomToPersonalSegment,
  onSharePersonalSegment,
  onJumpToNow,
  onJumpToYear0,
  onZoomOutFull,
  onZoomIn,
  onZoomOut,
}: TimelineNavBarProps) {
  return (
    <nav className="timeline-nav" aria-label="Timeline navigation">
      {hideTitle ? null : <p className="timeline-nav-title">Navigate time</p>}
      {rangesPanelOpen && onApplyPersonalSegment && onClearPersonalSegment ? (
        <PersonalSegmentControls
          personalSegment={personalSegment}
          onApply={onApplyPersonalSegment}
          onClear={onClearPersonalSegment}
          onZoomTo={onZoomToPersonalSegment}
          onShare={onSharePersonalSegment}
        />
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
          <NavIconButton label="Zoom out one scale" onClick={onZoomOut}>
            −
          </NavIconButton>
          <NavIconButton label="Zoom in one scale" onClick={onZoomIn}>
            +
          </NavIconButton>
        </div>
      </div>
    </nav>
  )
}
