export interface TimelineNavBarProps {
  onJumpToNow: () => void
  onJumpToYear0: () => void
  onZoomOutFull: () => void
  onZoomIn: () => void
  onZoomOut: () => void
}

const TIP_PAN_ZOOM =
  'Drag to pan · scroll to zoom between scales · double-tap a segment to zoom in'

export function TimelineNavBar({
  onJumpToNow,
  onJumpToYear0,
  onZoomOutFull,
  onZoomIn,
  onZoomOut,
}: TimelineNavBarProps) {
  return (
    <nav className="timeline-nav" aria-label="Timeline navigation">
      <p className="timeline-nav-title">Navigate time</p>
      <div className="timeline-nav-actions">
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
          className="timeline-nav-btn"
          onClick={onJumpToYear0}
          title="Center the view on year 0 (CE/BCE origin)"
        >
          Year 0
        </button>
        <button
          type="button"
          className="timeline-nav-btn"
          onClick={onZoomOutFull}
          title="Zoom out to billions scale (full deep time)"
        >
          Deep time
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
      <p className="timeline-nav-hint" title={TIP_PAN_ZOOM}>
        {TIP_PAN_ZOOM}
      </p>
    </nav>
  )
}
