import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { LodTier } from '../../data/types/timeline'
import {
  TIER_FILTER_OPTIONS,
  filterKeysForTier,
  type TierFilterState,
} from '../../state/tierFilters'

export interface TierFilterMenuProps {
  tier: LodTier
  filters: TierFilterState
  anchorRect: DOMRect
  onToggle: (tier: LodTier, filterId: string) => void
  onReset: (tier: LodTier) => void
  onClose: () => void
}

export function TierFilterMenu({
  tier,
  filters,
  anchorRect,
  onToggle,
  onReset,
  onClose,
}: TierFilterMenuProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const options = TIER_FILTER_OPTIONS[tier]

  useLayoutEffect(() => {
    const panel = panelRef.current
    const margin = 8
    const panelW = panel?.offsetWidth ?? 240
    const panelH = panel?.offsetHeight ?? 200
    let top = anchorRect.top
    let left = anchorRect.right + margin

    if (left + panelW > window.innerWidth - margin) {
      left = Math.max(margin, anchorRect.left - panelW - margin)
    }
    if (top + panelH > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - panelH - margin)
    }

    setPosition({ top, left })
  }, [anchorRect])

  useEffect(() => {
    const onDocPointer = (e: PointerEvent) => {
      if (panelRef.current?.contains(e.target as Node)) return
      onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('pointerdown', onDocPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDocPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  if (!options?.length) return null

  const allOn = filterKeysForTier(tier).every((k) => filters[tier]?.[k] !== false)

  return createPortal(
    <div
      ref={panelRef}
      className="tier-filter-menu"
      style={{ top: position.top, left: position.left }}
      role="dialog"
      aria-label="Tier segment filters"
      onClick={(e) => e.stopPropagation()}
    >
      <p className="tier-filter-menu-title">Show segments</p>
      <ul className="tier-filter-menu-list">
        {options.map((opt) => {
          const parentOn = filters[tier]?.[opt.id] !== false
          return (
            <li key={opt.id} className="tier-filter-menu-group">
              <label className="tier-filter-menu-option">
                <input
                  type="checkbox"
                  checked={parentOn}
                  onChange={() => onToggle(tier, opt.id)}
                />
                <span>{opt.label}</span>
              </label>
              {opt.facets?.length ? (
                <ul className="tier-filter-menu-sublist">
                  {opt.facets.map((facet) => {
                    const facetKey = `${opt.id}:${facet.id}`
                    const facetOn = filters[tier]?.[facetKey] !== false
                    return (
                      <li key={facetKey}>
                        <label className="tier-filter-menu-option tier-filter-menu-option--sub">
                          <input
                            type="checkbox"
                            checked={facetOn && parentOn}
                            disabled={!parentOn}
                            onChange={() => onToggle(tier, facetKey)}
                          />
                          <span>{facet.label}</span>
                        </label>
                      </li>
                    )
                  })}
                </ul>
              ) : null}
            </li>
          )
        })}
      </ul>
      <button
        type="button"
        className="tier-filter-menu-reset"
        onClick={() => onReset(tier)}
        disabled={allOn}
      >
        Show all
      </button>
    </div>,
    document.body,
  )
}
