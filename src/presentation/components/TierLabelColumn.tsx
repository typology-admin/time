import { useRef, useState } from 'react'
import { registerDoubleTap } from '../../state/doubleTap'
import { useCoarsePointer } from '../../state/hooks/useCoarsePointer'
import type { LodBand } from '../../data/types/lodBand'
import type { LodTier } from '../../data/types/timeline'
import { lodBandForTier } from '../../data/queries/fetchLodBands'
import { lodTierLabel, lodTierDescription } from '../../state/lod/tiers'
import { tierRowAccentCss } from '../../state/lod/tierColors'
import type { TierAccentHueOverrides } from '../../state/tierAccentColors'
import type { TierExpansionMode } from '../../state/tierExpansion'
import { TIER_FILTER_OPTIONS, type TierFilterState } from '../../state/tierFilters'
import type { TierRowLayoutMode } from '../../state/tierRowLayout'
import { TIER_LABEL_WIDTH_COLLAPSED, TIER_LABEL_WIDTH_EXPANDED } from '../../state/tierSidebar'
import type { TierBandLayout } from '../canvas/tierLayout'
import { IconGear } from './navIcons'
import { LodBandRevealMenu } from './LodBandRevealMenu'
import { TierFilterMenu } from './TierFilterMenu'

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
  lodBands: LodBand[]
  displayTiers: LodTier[]
  onToggleSidebar: () => void
  onCycleTier: (tier: LodTier) => void
  onToggleFilter: (tier: LodTier, filterId: string) => void
  onResetTierFilters: (tier: LodTier) => void
  onRevealLodBand: (bandId: LodTier) => void
  rowLayoutMode: TierRowLayoutMode
  onRowLayoutModeChange: (mode: TierRowLayoutMode) => void
  annotationsVisible: boolean
  onToggleAnnotationsVisible: () => void
  tierAccentHues: TierAccentHueOverrides
  onTierAccentHueChange: (tier: LodTier, hue: number) => void
  onResetTierAccentHue: (tier: LodTier) => void
}

export function TierLabelColumn({
  bands,
  sidebarCollapsed,
  filters,
  tierLabelMap,
  lodBands,
  displayTiers,
  onToggleSidebar,
  onCycleTier,
  onToggleFilter,
  onResetTierFilters,
  onRevealLodBand,
  rowLayoutMode,
  onRowLayoutModeChange,
  annotationsVisible,
  onToggleAnnotationsVisible,
  tierAccentHues,
  onTierAccentHueChange,
  onResetTierAccentHue,
}: TierLabelColumnProps) {
  const coarsePointer = useCoarsePointer()
  const lodBandsBtnRef = useRef<HTMLButtonElement>(null)
  const [filterMenu, setFilterMenu] = useState<{
    tier: LodTier
    anchorRect: DOMRect
  } | null>(null)
  const [lodBandsMenu, setLodBandsMenu] = useState<DOMRect | null>(null)
  const width = sidebarCollapsed ? TIER_LABEL_WIDTH_COLLAPSED : TIER_LABEL_WIDTH_EXPANDED
  const holistic = bands.length > 0 && bands.every((b) => b.holistic)
  const holisticHeight = bands[0]?.height ?? 0

  const toggleLodBandsMenu = () => {
    if (lodBandsMenu) {
      setLodBandsMenu(null)
      return
    }
    const rect = lodBandsBtnRef.current?.getBoundingClientRect()
    if (rect) {
      setFilterMenu(null)
      setLodBandsMenu(rect)
    }
  }

  return (
    <div className="tier-label-column-wrap" style={{ width }}>
      <div className="tier-sidebar-controls-anchor" aria-hidden>
        <div className="tier-sidebar-controls">
        <button
          type="button"
          className="tier-sidebar-toggle"
          onClick={(e) => {
            e.stopPropagation()
            onToggleSidebar()
            setFilterMenu(null)
            setLodBandsMenu(null)
          }}
          title={sidebarCollapsed ? 'Expand tier sidebar' : 'Minimize tier sidebar'}
          aria-label={sidebarCollapsed ? 'Expand tier sidebar' : 'Minimize tier sidebar'}
          aria-expanded={!sidebarCollapsed}
        >
          <LayersIcon collapsed={sidebarCollapsed} />
        </button>
        <button
          ref={lodBandsBtnRef}
          type="button"
          className={`tier-lod-bands-toggle${lodBandsMenu ? ' is-open' : ''}`}
          onClick={(e) => {
            e.stopPropagation()
            toggleLodBandsMenu()
          }}
          title="Row and scale band settings"
          aria-label="Row and scale band settings"
          aria-expanded={lodBandsMenu !== null}
        >
          <IconGear size={14} />
        </button>
        </div>
      </div>
      <div
        className={`tier-label-column${sidebarCollapsed ? ' is-sidebar-collapsed' : ''}`}
        style={{ minHeight: '100%' }}
      >
        {holistic ? (
          <div
            className="tier-label-holistic-stack"
            style={{ top: 0, height: holisticHeight }}
          >
            {bands.map((band) => (
                <TierLabelRow
                  key={band.tier}
                  band={band}
                  sidebarCollapsed={sidebarCollapsed}
                  filterOpen={filterMenu?.tier === band.tier}
                  coarsePointer={coarsePointer}
                  tierLabelMap={tierLabelMap}
                  onCycleTier={onCycleTier}
                  onToggleFilterMenu={(rect) => {
                    setLodBandsMenu(null)
                    if (filterMenu?.tier === band.tier) setFilterMenu(null)
                    else setFilterMenu({ tier: band.tier, anchorRect: rect })
                  }}
                  holistic
                />
              ))}
          </div>
        ) : (
          bands.map((band) => (
              <TierLabelRow
                key={band.tier}
                band={band}
                sidebarCollapsed={sidebarCollapsed}
                filterOpen={filterMenu?.tier === band.tier}
                coarsePointer={coarsePointer}
                tierLabelMap={tierLabelMap}
                onCycleTier={onCycleTier}
                onToggleFilterMenu={(rect) => {
                  setLodBandsMenu(null)
                  if (filterMenu?.tier === band.tier) setFilterMenu(null)
                  else setFilterMenu({ tier: band.tier, anchorRect: rect })
                }}
              />
            ))
        )}

        {filterMenu ? (
          <TierFilterMenu
            tier={filterMenu.tier}
            rowLabel={lodTierLabel(filterMenu.tier, tierLabelMap)}
            rowDescription={lodTierDescription(
              filterMenu.tier,
              lodBandForTier(lodBands, filterMenu.tier)?.description,
            )}
            filters={filters}
            tierAccentHues={tierAccentHues}
            anchorRect={filterMenu.anchorRect}
            onToggle={onToggleFilter}
            onReset={onResetTierFilters}
            onTierAccentHueChange={onTierAccentHueChange}
            onResetTierAccentHue={onResetTierAccentHue}
            onClose={() => setFilterMenu(null)}
          />
        ) : null}
      </div>
      {lodBandsMenu ? (
        <LodBandRevealMenu
          bands={lodBands}
          displayTiers={displayTiers}
          anchorRect={lodBandsMenu}
          ignoreRef={lodBandsBtnRef}
          rowLayoutMode={rowLayoutMode}
          onRowLayoutModeChange={onRowLayoutModeChange}
          annotationsVisible={annotationsVisible}
          onToggleAnnotationsVisible={onToggleAnnotationsVisible}
          onRevealBand={onRevealLodBand}
          onClose={() => setLodBandsMenu(null)}
        />
      ) : null}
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
  filterOpen,
  coarsePointer,
  tierLabelMap,
  onCycleTier,
  onToggleFilterMenu,
  holistic = false,
}: {
  band: TierBandLayout
  sidebarCollapsed: boolean
  filterOpen: boolean
  coarsePointer: boolean
  tierLabelMap?: Record<string, string>
  onCycleTier: (tier: LodTier) => void
  onToggleFilterMenu: (rect: DOMRect) => void
  holistic?: boolean
}) {
  const rowRef = useRef<HTMLDivElement>(null)
  const lastTapRef = useRef({ time: 0, x: 0, y: 0 })
  const hasFilters = Boolean(TIER_FILTER_OPTIONS[band.tier]?.length)
  const rowAccent = tierRowAccentCss(band.tier)

  const openFilterMenu = () => {
    const rect = rowRef.current?.getBoundingClientRect()
    if (rect) onToggleFilterMenu(rect)
  }

  return (
    <div
      ref={rowRef}
      className={`tier-label-row${holistic ? ' tier-label-row--holistic' : ''}`}
      style={holistic ? undefined : { top: band.yTop, height: band.height }}
    >
      <button
        type="button"
        className={`tier-label-btn tier-label-btn--${band.expansion}${filterOpen ? ' is-filter-open' : ''}`}
        style={{ borderLeftColor: rowAccent }}
        title="Tap ▾ to collapse or expand this row"
        aria-expanded={band.expansion !== 'collapsed'}
        onClick={(e) => {
          e.stopPropagation()
          if (coarsePointer) return
          onCycleTier(band.tier)
        }}
        onPointerUp={(e) => {
          if (e.button !== 0 || !coarsePointer) return
          e.stopPropagation()
          const { fired, next } = registerDoubleTap(
            lastTapRef.current,
            e.clientX,
            e.clientY,
            Date.now(),
            { intervalMs: 520, slopPx: 40 },
          )
          lastTapRef.current = next
          if (fired && hasFilters && !sidebarCollapsed) {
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
      {!sidebarCollapsed ? (
        <button
          type="button"
          className={`tier-label-settings-btn${filterOpen ? ' is-filter-open is-visible' : ''}`}
          title="Row settings"
          aria-label={`Settings for ${lodTierLabel(band.tier, tierLabelMap)}`}
          aria-expanded={filterOpen}
          onClick={(e) => {
            e.stopPropagation()
            openFilterMenu()
          }}
        >
          <IconGear size={13} />
        </button>
      ) : null}
    </div>
  )
}
