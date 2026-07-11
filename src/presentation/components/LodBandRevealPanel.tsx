import type { LodBand } from '../../data/types/lodBand'
import type { LodTier } from '../../data/types/timeline'
import type { TierRowLayoutMode } from '../../state/tierRowLayout'
import { SectionHintTooltip } from './SectionHintTooltip'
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

      <section className="timeline-lod-reveal-section">
        <SectionHintTooltip
          title="Labels"
          hint="Show or hide segment and event labels across the timeline."
          hintId="lod-labels-hint"
        />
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
      </section>

      <section className="timeline-lod-reveal-section">
        <SectionHintTooltip
          title="Scale bands"
          hint="Show an additional row for deeper or specialized scales."
          hintId="lod-scale-bands-hint"
        />
        {!hidden.length ? (
          <p className="timeline-lod-reveal-empty">All scale bands visible</p>
        ) : (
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
        )}
      </section>
    </div>
  )
}
