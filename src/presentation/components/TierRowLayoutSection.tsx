import type { TierRowLayoutMode } from '../../state/tierRowLayout'
import { SectionHintTooltip } from './SectionHintTooltip'

export interface TierRowLayoutSectionProps {
  rowLayoutMode: TierRowLayoutMode
  onRowLayoutModeChange: (mode: TierRowLayoutMode) => void
}

export function TierRowLayoutSection({
  rowLayoutMode,
  onRowLayoutModeChange,
}: TierRowLayoutSectionProps) {
  const layoutHint =
    rowLayoutMode === 'combined'
      ? 'All scale bands share one overlapping row.'
      : 'Each scale band gets its own row.'

  return (
    <section className="timeline-lod-reveal-section timeline-lod-reveal-section--first">
      <SectionHintTooltip
        title="Row layout"
        hint={layoutHint}
        hintId="lod-row-layout-hint"
      />
      <div className="tier-filter-layout-toggle" role="radiogroup" aria-label="Row layout">
        <button
          type="button"
          role="radio"
          className={`tier-filter-layout-btn${rowLayoutMode === 'combined' ? ' is-active' : ''}`}
          aria-checked={rowLayoutMode === 'combined'}
          onClick={() => onRowLayoutModeChange('combined')}
        >
          Combined
        </button>
        <button
          type="button"
          role="radio"
          className={`tier-filter-layout-btn${rowLayoutMode === 'divided' ? ' is-active' : ''}`}
          aria-checked={rowLayoutMode === 'divided'}
          onClick={() => onRowLayoutModeChange('divided')}
        >
          Divided
        </button>
      </div>
    </section>
  )
}
