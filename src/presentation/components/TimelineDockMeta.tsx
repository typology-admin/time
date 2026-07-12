import { useLocale } from '../../state/hooks/useLocale'
import { SNAP_COUNT, ZOOM_SNAPS } from '../../state/lod/zoomSnaps'
import { describeViewport, zoomSnapLabelPositions } from '../../state/viewportLabel'
import type { ZoomState } from '../../data/types/timeline'

export interface TimelineDockMetaProps {
  zoom: ZoomState
  statusSuffix: string | null
  onZoomLevel: (level: number) => void
}

const SNAP_TOOLTIPS: Record<string, string> = {
  billions: 'Billions of years — full deep time (Big Bang to today)',
  millions: 'Millions of years — geology and early life',
  thousands: 'Thousands of years — civilizations and recorded history',
  months: 'Months — one year on screen with monthly divisions',
  weeks: 'Weeks — about three months with weekly divisions',
  days: 'Days — a few weeks with daily divisions',
}

export function TimelineDockMeta({ zoom, statusSuffix, onZoomLevel }: TimelineDockMetaProps) {
  const { t } = useLocale()
  const labelPositions = zoomSnapLabelPositions()

  return (
    <div className="timeline-nav-dock-meta">
      <span className="timeline-zoom-title">{t.nav.zoom}</span>
      <label className="timeline-zoom">
        <div className="timeline-zoom-track">
          <input
            type="range"
            min={0}
            max={SNAP_COUNT - 1}
            step={1}
            value={zoom.snapIndex}
            onChange={(e) => {
              const index = Number(e.target.value)
              onZoomLevel(index / Math.max(1, SNAP_COUNT - 1))
            }}
            title={`Snaps: ${ZOOM_SNAPS.map((s) => s.label).join(' → ')}`}
          />
          <span className="timeline-zoom-labels">
            {ZOOM_SNAPS.map((s, i) => (
              <span
                key={s.key}
                className="timeline-zoom-snap"
                style={{ left: `${labelPositions[i]}%` }}
                title={SNAP_TOOLTIPS[s.key] ?? s.label}
              >
                {s.label[0]}
              </span>
            ))}
          </span>
        </div>
      </label>
      <p className="timeline-meta" title={describeViewport(zoom)}>
        {describeViewport(zoom)}
        {statusSuffix}
      </p>
    </div>
  )
}
