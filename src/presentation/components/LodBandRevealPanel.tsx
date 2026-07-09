import type { LodBand } from '../../data/types/lodBand'
import type { LodTier } from '../../data/types/timeline'
import type { TierRowLayoutMode } from '../../state/tierRowLayout'
import { TierRowLayoutSection } from './TierRowLayoutSection'

export interface LodBandRevealPanelProps {
  bands: LodBand[]
  displayTiers: LodTier[]
  onRevealBand: (bandId: LodTier) => void
  rowLayoutMode: TierRowLayoutMode
  onRowLayoutModeChange: (mode: TierRowLayoutMode) => void
  annotationsVisible: boolean
  onToggleAnnotationsVisible: () => void
}

export function LodBandRevealPanel({
  bands,
  displayTiers,
  onRevealBand,
  rowLayoutMode,
  onRowLayoutModeChange,
  annotationsVisible,
  onToggleAnnotationsVisible,
}: LodBandRevealPanelProps) {
  const visible = new Set(displayTiers)
  const hidden = bands
    .filter((b) => !visible.has(b.id))
    .sort((a, b) => b.scale_order - a.scale_order)

  return (
    <div className="timeline-lod-reveal">
      <TierRowLayoutSection
        rowLayoutMode={rowLayoutMode}
        onRowLayoutModeChange={onRowLayoutModeChange}
      />
      <div className="timeline-lod-reveal-section">
        <p className="timeline-lod-reveal-title tier-filter-menu-title--section">Labels</p>
        <p className="timeline-lod-reveal-hint">
          Show or hide segment and event labels across the timeline.
        </p>
        <button
          type="button"
          className={`timeline-lod-reveal-btn timeline-lod-reveal-btn--toggle${annotationsVisible ? ' is-active' : ''}`}
          onClick={onToggleAnnotationsVisible}
          aria-pressed={annotationsVisible}
        >
          <span className="timeline-lod-reveal-label">
            {annotationsVisible ? 'Segment and event labels' : 'Labels hidden'}
          </span>
          <span className="timeline-lod-reveal-action">
            {annotationsVisible ? 'Hide' : 'Show'}
          </span>
        </button>
      </div>
      <div className="timeline-lod-reveal-section">
        <p className="timeline-lod-reveal-title tier-filter-menu-title--section">Scale bands</p>
        {!hidden.length ? (
          <p className="timeline-lod-reveal-hint">All registered scale bands are visible.</p>
        ) : (
          <>
            <p className="timeline-lod-reveal-hint">
              Show an additional row for deeper or specialized scales.
            </p>
            <ul className="timeline-lod-reveal-list">
              {hidden.map((band) => (
                <li key={band.id}>
                  <button
                    type="button"
                    className="timeline-lod-reveal-btn"
                    onClick={() => onRevealBand(band.id)}
                  >
                    <span className="timeline-lod-reveal-label">{band.label}</span>
                    <span className="timeline-lod-reveal-action">Show</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
