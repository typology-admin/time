import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { LodTier } from '../../data/types/timeline'
import type { TierAccentHueOverrides } from '../../state/tierAccentColors'
import {
  TIER_FILTER_OPTIONS,
  facetKeysForParent,
  filterKeysForTier,
  type TierFilterState,
} from '../../state/tierFilters'
import { TierRowColorSection } from './TierRowColorSection'

export interface TierFilterMenuProps {
  tier: LodTier
  rowLabel: string
  rowDescription: string
  filters: TierFilterState
  tierAccentHues: TierAccentHueOverrides
  anchorRect: DOMRect
  onToggle: (tier: LodTier, filterId: string) => void
  onReset: (tier: LodTier) => void
  onTierAccentHueChange: (tier: LodTier, hue: number) => void
  onResetTierAccentHue: (tier: LodTier) => void
  onClose: () => void
}

function ParentFilterCheckbox({
  checked,
  indeterminate,
  onChange,
}: {
  checked: boolean
  indeterminate: boolean
  onChange: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate
  }, [indeterminate, checked])

  return (
    <input ref={inputRef} type="checkbox" checked={checked} onChange={onChange} />
  )
}

function expansionGlyph(expanded: boolean): string {
  return expanded ? '▾' : '▸'
}

function defaultExpandedGroups(
  tier: LodTier,
  filters: TierFilterState,
  options: NonNullable<(typeof TIER_FILTER_OPTIONS)[LodTier]>,
): Set<string> {
  const initial = new Set<string>()
  for (const opt of options) {
    if (!opt.facets?.length) continue
    const parentOn = filters[tier]?.[opt.id] !== false
    if (!parentOn) continue
    const facetKeys = facetKeysForParent(tier, opt.id)
    if (facetKeys.some((k) => filters[tier]?.[k] !== false)) initial.add(opt.id)
  }
  return initial
}

export function TierFilterMenu({
  tier,
  rowLabel,
  rowDescription,
  filters,
  tierAccentHues,
  anchorRect,
  onToggle,
  onReset,
  onTierAccentHueChange,
  onResetTierAccentHue,
  onClose,
}: TierFilterMenuProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const [colorPickerOpen, setColorPickerOpen] = useState(false)
  const options = TIER_FILTER_OPTIONS[tier]
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() =>
    options?.length ? defaultExpandedGroups(tier, filters, options) : new Set(),
  )

  const toggleGroupExpanded = (groupId: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(groupId)) next.delete(groupId)
      else next.add(groupId)
      return next
    })
  }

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
  }, [anchorRect, options?.length, expandedGroups.size])

  useEffect(() => {
    const onDocPointer = (e: PointerEvent) => {
      if (colorPickerOpen) return
      if (panelRef.current?.contains(e.target as Node)) return
      onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (colorPickerOpen) return
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('pointerdown', onDocPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDocPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose, colorPickerOpen])

  const allOn = options?.length
    ? filterKeysForTier(tier).every((k) => filters[tier]?.[k] !== false)
    : true

  return createPortal(
    <div
      ref={panelRef}
      className="tier-filter-menu"
      style={{ top: position.top, left: position.left }}
      role="dialog"
      aria-label="Row settings"
      onClick={(e) => e.stopPropagation()}
    >
      <TierRowColorSection
        tier={tier}
        rowLabel={rowLabel}
        rowDescription={rowDescription}
        overrides={tierAccentHues}
        onHueChange={onTierAccentHueChange}
        onReset={onResetTierAccentHue}
        onPickerOpenChange={setColorPickerOpen}
      />
      {options?.length ? (
        <>
          <div className="tier-filter-menu-scroll-wrap">
            <div className="tier-filter-menu-scroll-line" aria-hidden="true" />
            <div className="tier-filter-menu-scroll">
              <p className="tier-filter-menu-title tier-filter-menu-title--section">Show segments</p>
              <ul className="tier-filter-menu-list">
                {options.map((opt) => {
                  const parentOn = filters[tier]?.[opt.id] !== false
                  const facetKeys = facetKeysForParent(tier, opt.id)
                  const hasFacets = Boolean(opt.facets?.length)
                  const groupExpanded = expandedGroups.has(opt.id)
                  const enabledChildren = facetKeys.filter((k) => filters[tier]?.[k] !== false).length
                  const parentIndeterminate =
                    parentOn &&
                    facetKeys.length > 0 &&
                    enabledChildren > 0 &&
                    enabledChildren < facetKeys.length
                  return (
                    <li key={opt.id} className="tier-filter-menu-group">
                      <div className="tier-filter-menu-group-head">
                        {hasFacets ? (
                          <button
                            type="button"
                            className={`tier-filter-menu-collapse${groupExpanded ? ' is-expanded' : ''}`}
                            aria-expanded={groupExpanded}
                            aria-label={`${groupExpanded ? 'Collapse' : 'Expand'} ${opt.label}`}
                            onClick={() => toggleGroupExpanded(opt.id)}
                          >
                            {expansionGlyph(groupExpanded)}
                          </button>
                        ) : (
                          <span className="tier-filter-menu-collapse tier-filter-menu-collapse--spacer" aria-hidden />
                        )}
                        <label className="tier-filter-menu-option">
                          <ParentFilterCheckbox
                            checked={parentOn}
                            indeterminate={parentIndeterminate}
                            onChange={() => onToggle(tier, opt.id)}
                          />
                          <span>{opt.label}</span>
                        </label>
                      </div>
                      {hasFacets && groupExpanded ? (
                        <ul className="tier-filter-menu-sublist">
                          {opt.facets!.map((facet) => {
                            const facetKey = `${opt.id}:${facet.id}`
                            const facetOn = filters[tier]?.[facetKey] !== false
                            return (
                              <li key={facetKey}>
                                <label className="tier-filter-menu-option tier-filter-menu-option--sub">
                                  <input
                                    type="checkbox"
                                    checked={facetOn}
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
            </div>
          </div>
        </>
      ) : null}
    </div>,
    document.body,
  )
}
