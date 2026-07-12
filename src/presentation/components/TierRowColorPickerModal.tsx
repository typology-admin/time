import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import type { LodTier } from '../../data/types/timeline'
import { defaultTierAccentHue, getCanvasTheme, resolveTierAccentHue } from '../../state/lod/tierColors'
import type { TierAccentHueOverrides } from '../../state/tierAccentColors'
import { hexToHue, hslToHex } from './tierColorUtils'
import { TierRowColorPicker } from './TierRowColorPicker'
import { useLocale } from '../../state/hooks/useLocale'
import { interpolate } from '../../i18n/interpolate'

export interface TierRowColorPickerModalProps {
  open: boolean
  tier: LodTier
  overrides: TierAccentHueOverrides
  onHueChange: (tier: LodTier, hue: number) => void
  onReset: (tier: LodTier) => void
  onClose: () => void
}

function accentHexForTier(tier: LodTier, hue: number): string {
  const theme = getCanvasTheme()
  if (tier === 'tier_7_economy') {
    return theme === 'dark' ? hslToHex(hue, 10, 58) : hslToHex(hue, 12, 42)
  }
  return theme === 'dark' ? hslToHex(hue, 62, 62) : hslToHex(hue, 58, 42)
}

export function TierRowColorPickerModal({
  open,
  tier,
  overrides,
  onHueChange,
  onReset,
  onClose,
}: TierRowColorPickerModalProps) {
  const { t } = useLocale()
  const m = t.modals.tierColor
  const c = t.modals.common
  const titleId = useId()
  const hue = resolveTierAccentHue(tier, overrides)
  const [draftHex, setDraftHex] = useState(() => accentHexForTier(tier, hue))
  const isCustom = overrides[tier] != null

  useEffect(() => {
    if (open) setDraftHex(accentHexForTier(tier, hue))
  }, [open, tier, hue])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [open, onClose])

  if (!open) return null

  const applyHex = (hex: string) => {
    setDraftHex(hex)
    const nextHue = hexToHue(hex)
    if (nextHue != null) onHueChange(tier, nextHue)
  }

  return createPortal(
    <div className="timeline-modal-root" role="presentation" onClick={onClose}>
      <div
        className="timeline-glass-panel tier-row-color-picker-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="timeline-modal-header">
          <h2 id={titleId} className="timeline-modal-title">
            {m.title}
          </h2>
        </header>
        <div className="timeline-modal-content tier-row-color-picker-body">
          <TierRowColorPicker value={draftHex} onChange={applyHex} />
          <p className="timeline-modal-body tier-filter-menu-hint">
            {isCustom
              ? interpolate(m.customHint, { hue: defaultTierAccentHue(tier) })
              : m.defaultHint}
          </p>
        </div>
        <footer className="timeline-modal-actions timeline-confirm-actions">
          {isCustom ? (
            <button
              type="button"
              className="timeline-nav-btn timeline-confirm-btn"
              onClick={() => {
                onReset(tier)
                onClose()
              }}
            >
              {c.reset}
            </button>
          ) : null}
          <button
            type="button"
            className="timeline-nav-btn timeline-confirm-btn timeline-confirm-btn--primary"
            onClick={onClose}
          >
            {c.done}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}
