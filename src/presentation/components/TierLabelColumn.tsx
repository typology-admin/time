import { useRef, useState } from 'react'
import { registerDoubleTap } from '../../state/doubleTap'
import { useCoarsePointer } from '../../state/hooks/useCoarsePointer'
import type { LodTier } from '../../data/types/timeline'
import { lodTierLabel } from '../../state/lod/tiers'
import { TIER_FILTER_OPTIONS, type TierFilterState } from '../../state/tierFilters'
import type { TierExpansionMode } from '../../state/tierExpansion'
import { TIER_LABEL_WIDTH_COLLAPSED, TIER_LABEL_WIDTH_EXPANDED } from '../../state/tierSidebar'
import type { TierBandLayout } from '../canvas/tierLayout'
import { TierFilterMenu } from './TierFilterMenu'

const TIER_ACCENT_CLASS: Partial<Record<LodTier, string>> = {
  tier_5_human: 'tier-label-btn--human',
  tier_7_economy: 'tier-label-btn--economy',
  tier_6_science: 'tier-label-btn--science',
  tier_4_cultural: 'tier-label-btn--cultural',
  tier_3_era: 'tier-label-btn--era',
  tier_2_geologic: 'tier-label-btn--geologic',
  tier_1_galactic: 'tier-label-btn--galactic',
}

const TIER_SHORT: Partial<Record<LodTier, string>> = {
  tier_5_human: 'H',
  tier_7_economy: '$',
  tier_6_science: 'S',
  tier_4_cultural: 'A',
  tier_3_era: 'E',
  tier_2_geologic: 'G',
  tier_1_galactic: '★',
}

function expansionGlyph(mode: TierExpansionMode): string {
  return mode === 'collapsed' ? '▸' : '▾'
}

export interface TierLabelColumnProps {
  bands: TierBandLayout[]
  sidebarCollapsed: boolean
  filters: TierFilterState
  tierLabelMap?: Record<string, string>
  onToggleSidebar: () => void
  onCycleTier: (tier: LodTier) => void
  onToggleFilter: (tier: LodTier, filterId: string) => void
  onResetTierFilters: (tier: LodTier) => void
}

export function TierLabelColumn({
  bands,
  sidebarCollapsed,
  filters,
  tierLabelMap,
  onToggleSidebar,
  onCycleTier,
  onToggleFilter,
  onResetTierFilters,
}: TierLabelColumnProps) {
  const coarsePointer = useCoarsePointer()
  const [filterMenu, setFilterMenu] = useState<{
    tier: LodTier
    anchorRect: DOMRect
  } | null>(null)
  const width = sidebarCollapsed ? TIER_LABEL_WIDTH_COLLAPSED : TIER_LABEL_WIDTH_EXPANDED

  return (
    <div className="tier-label-column-wrap" style={{ width }}>
      <div
        className={`tier-label-column${sidebarCollapsed ? ' is-sidebar-collapsed' : ''}`}
        style={{ minHeight: '100%' }}
      >
        {bands.map((band) => {
        const hasFilters = Boolean(TIER_FILTER_OPTIONS[band.tier]?.length)
        return (
          <TierLabelRow
            key={band.tier}
            band={band}
            sidebarCollapsed={sidebarCollapsed}
            hasFilters={hasFilters}
            filterOpen={filterMenu?.tier === band.tier}
            coarsePointer={coarsePointer}
            tierLabelMap={tierLabelMap}
            onCycleTier={onCycleTier}
            onToggleFilterMenu={(rect) => {
              if (filterMenu?.tier === band.tier) setFilterMenu(null)
              else setFilterMenu({ tier: band.tier, anchorRect: rect })
            }}
          />
        )
        })}

        {filterMenu ? (
          <TierFilterMenu
            tier={filterMenu.tier}
            filters={filters}
            anchorRect={filterMenu.anchorRect}
            onToggle={onToggleFilter}
            onReset={onResetTierFilters}
            onClose={() => setFilterMenu(null)}
          />
        ) : null}
      </div>
      <button
        type="button"
        className="tier-sidebar-toggle"
        onClick={(e) => {
          e.stopPropagation()
          onToggleSidebar()
          setFilterMenu(null)
        }}
        title={sidebarCollapsed ? 'Expand tier sidebar' : 'Minimize tier sidebar'}
        aria-label={sidebarCollapsed ? 'Expand tier sidebar' : 'Minimize tier sidebar'}
        aria-expanded={!sidebarCollapsed}
      >
        <LayersIcon collapsed={sidebarCollapsed} />
      </button>
    </div>
  )
}

function LayersIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg
      className="tier-sidebar-toggle-icon"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 3L3 8l9 5 9-5-9-5z" />
      <path d={collapsed ? 'M3 14l9 5 9-5' : 'M3 12l9 5 9-5'} />
      {!collapsed ? <path d="M3 16l9 5 9-5" /> : null}
    </svg>
  )
}

function TierLabelRow({
  band,
  sidebarCollapsed,
  hasFilters,
  filterOpen,
  coarsePointer,
  tierLabelMap,
  onCycleTier,
  onToggleFilterMenu,
}: {
  band: TierBandLayout
  sidebarCollapsed: boolean
  hasFilters: boolean
  filterOpen: boolean
  coarsePointer: boolean
  tierLabelMap?: Record<string, string>
  onCycleTier: (tier: LodTier) => void
  onToggleFilterMenu: (rect: DOMRect) => void
}) {
  const btnRef = useRef<HTMLButtonElement>(null)
  const lastTapRef = useRef({ time: 0, x: 0, y: 0 })

  const openFilterMenu = () => {
    const rect = btnRef.current?.getBoundingClientRect()
    if (rect) onToggleFilterMenu(rect)
  }

  return (
    <div
      className="tier-label-row"
      style={{ top: band.yTop, height: band.height }}
    >
      <button
        ref={btnRef}
        type="button"
        className={`tier-label-btn ${TIER_ACCENT_CLASS[band.tier] ?? 'tier-label-btn--era'} tier-label-btn--${band.expansion}${filterOpen ? ' is-filter-open' : ''}`}
        title={
          hasFilters && !sidebarCollapsed
            ? coarsePointer
              ? 'Double-tap for segment filters · tap ▾ to collapse row'
              : 'Click to choose which segments appear · click ▾ to collapse row'
            : 'Tap to collapse or expand this row'
        }
        aria-expanded={band.expansion !== 'collapsed'}
        onClick={(e) => {
          e.stopPropagation()
          if (coarsePointer) return
          if (sidebarCollapsed || !hasFilters) {
            onCycleTier(band.tier)
            return
          }
          openFilterMenu()
        }}
        onPointerUp={(e) => {
          if (e.button !== 0 || sidebarCollapsed || !hasFilters || !coarsePointer) return
          e.stopPropagation()
          const { fired, next } = registerDoubleTap(
            lastTapRef.current,
            e.clientX,
            e.clientY,
            Date.now(),
            { intervalMs: 520, slopPx: 40 },
          )
          lastTapRef.current = next
          if (fired) {
            openFilterMenu()
            return
          }
          onCycleTier(band.tier)
        }}
      >
        <span
          className="tier-label-glyph"
          role="button"
          tabIndex={0}
          aria-label={band.expansion === 'collapsed' ? 'Expand row' : 'Collapse row'}
          onClick={(e) => {
            e.stopPropagation()
            onCycleTier(band.tier)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              e.stopPropagation()
              onCycleTier(band.tier)
            }
          }}
        >
          {expansionGlyph(band.expansion)}
        </span>
        {sidebarCollapsed ? (
          <span className="tier-label-short" aria-hidden>
            {TIER_SHORT[band.tier] ?? band.tier.replace('tier_', '').slice(0, 1).toUpperCase()}
          </span>
        ) : (
          <span className="tier-label-text">{lodTierLabel(band.tier, tierLabelMap)}</span>
        )}
      </button>
    </div>
  )
}
