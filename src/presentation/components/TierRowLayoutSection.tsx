import type { TierRowLayoutMode } from '../../state/tierRowLayout'

export interface TierRowLayoutSectionProps {
  rowLayoutMode: TierRowLayoutMode
  onRowLayoutModeChange: (mode: TierRowLayoutMode) => void
}

export function TierRowLayoutSection({
  rowLayoutMode,
  onRowLayoutModeChange,
}: TierRowLayoutSectionProps) {
  return (
    <div className="tier-filter-menu-layout">
      <p className="tier-filter-menu-title">Row layout</p>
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
      <p className="tier-filter-menu-hint">
        {rowLayoutMode === 'combined'
          ? 'All scale bands share one overlapping row.'
          : 'Each scale band gets its own row.'}
      </p>
    </div>
  )
}
