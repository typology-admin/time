import type { LodTier } from '../../data/types/timeline'
import { LOD_LABELS } from '../../state/lod/tiers'
import type { TierExpansionMode } from '../../state/tierExpansion'
import { TIER_LABEL_TOOLTIP } from '../../state/tierExpansion'
import type { TierBandLayout } from '../canvas/tierLayout'
import { TIER_LABEL_WIDTH } from '../canvas/tierLayout'

const TIER_ACCENT_CLASS: Record<LodTier, string> = {
  tier_5_human: 'tier-label-btn--human',
  tier_6_science: 'tier-label-btn--science',
  tier_4_cultural: 'tier-label-btn--cultural',
  tier_3_era: 'tier-label-btn--era',
  tier_2_geologic: 'tier-label-btn--geologic',
  tier_1_galactic: 'tier-label-btn--galactic',
}

function expansionGlyph(mode: TierExpansionMode): string {
  if (mode === 'collapsed') return '▸'
  if (mode === 'compact') return '▾'
  return '▾+'
}

export interface TierLabelColumnProps {
  bands: TierBandLayout[]
  onCycleTier: (tier: LodTier) => void
}

export function TierLabelColumn({ bands, onCycleTier }: TierLabelColumnProps) {
  return (
    <div className="tier-label-column" style={{ width: TIER_LABEL_WIDTH }}>
      {bands.map((band) => (
        <button
          key={band.tier}
          type="button"
          className={`tier-label-btn ${TIER_ACCENT_CLASS[band.tier]} tier-label-btn--${band.expansion}`}
          style={{ top: band.yTop, height: band.height }}
          title={TIER_LABEL_TOOLTIP}
          aria-expanded={band.expansion !== 'collapsed'}
          onClick={(e) => {
            e.stopPropagation()
            onCycleTier(band.tier)
          }}
        >
          <span className="tier-label-glyph" aria-hidden>
            {expansionGlyph(band.expansion)}
          </span>
          <span className="tier-label-text">{LOD_LABELS[band.tier]}</span>
        </button>
      ))}
    </div>
  )
}
