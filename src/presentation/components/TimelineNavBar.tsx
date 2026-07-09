import type { PersonalSegment } from '../../data/types/personalSegment'
import { useLocale } from '../../state/hooks/useLocale'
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
  const { t } = useLocale()
  return (
    <nav className="timeline-nav" aria-label={t.nav.navigateTime}>
      {hideTitle ? null : <p className="timeline-nav-title">{t.nav.navigateTime}</p>}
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
          title={t.nav.deepTimeTitle}
        >
          {t.nav.deepTime}
        </button>
        <button
          type="button"
          className="timeline-nav-btn timeline-nav-btn--center"
          onClick={onJumpToYear0}
          title={t.nav.year0Title}
        >
          {t.nav.year0}
        </button>
        <div className="timeline-nav-actions-end">
          <button
            type="button"
            className="timeline-nav-btn timeline-nav-btn--primary"
            onClick={onJumpToNow}
            title={t.nav.nowTitle}
          >
            {t.nav.now}
          </button>
          <NavIconButton label={t.nav.zoomOut} onClick={onZoomOut}>
            −
          </NavIconButton>
          <NavIconButton label={t.nav.zoomIn} onClick={onZoomIn}>
            +
          </NavIconButton>
        </div>
      </div>
    </nav>
  )
}
