import type { LodBand } from '../../data/types/lodBand'
import type { LodTier } from '../../data/types/timeline'

export interface LodBandRevealPanelProps {
  bands: LodBand[]
  displayTiers: LodTier[]
  onRevealBand: (bandId: LodTier) => void
}

export function LodBandRevealPanel({ bands, displayTiers, onRevealBand }: LodBandRevealPanelProps) {
  const visible = new Set(displayTiers)
  const hidden = bands
    .filter((b) => !visible.has(b.id))
    .sort((a, b) => b.scale_order - a.scale_order)

  if (!hidden.length) {
    return (
      <div className="timeline-lod-reveal">
        <p className="timeline-lod-reveal-title">Scale bands</p>
        <p className="timeline-lod-reveal-hint">All registered scale bands are visible.</p>
      </div>
    )
  }

  return (
    <div className="timeline-lod-reveal">
      <p className="timeline-lod-reveal-title">Scale bands</p>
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
    </div>
  )
}
