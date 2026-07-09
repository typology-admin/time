import { useState } from 'react'
import type { LodTier } from '../../data/types/timeline'
import { getCanvasTheme, resolveTierAccentHue, tierAccentCssFromHue } from '../../state/lod/tierColors'
import type { TierAccentHueOverrides } from '../../state/tierAccentColors'
import { TierRowColorPickerModal } from './TierRowColorPickerModal'

export interface TierRowColorSectionProps {
  tier: LodTier
  rowLabel: string
  rowDescription: string
  overrides: TierAccentHueOverrides
  onHueChange: (tier: LodTier, hue: number) => void
  onReset: (tier: LodTier) => void
  onPickerOpenChange?: (open: boolean) => void
}

export function TierRowColorSection({
  tier,
  rowLabel,
  rowDescription,
  overrides,
  onHueChange,
  onReset,
  onPickerOpenChange,
}: TierRowColorSectionProps) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const hue = resolveTierAccentHue(tier, overrides)
  const swatch = tierAccentCssFromHue(tier, hue, getCanvasTheme())

  const setOpen = (open: boolean) => {
    setPickerOpen(open)
    onPickerOpenChange?.(open)
  }

  return (
    <>
      <div className="tier-row-color-section">
        <button
          type="button"
          className="tier-row-color-trigger"
          style={{ backgroundColor: swatch }}
          onClick={() => setOpen(true)}
          aria-label="Change row color"
          title="Change row color"
        />
        <div className="tier-row-color-copy">
          <p className="tier-filter-menu-title tier-filter-menu-title--inline">{rowLabel} row</p>
          <p className="tier-filter-menu-hint">{rowDescription}</p>
        </div>
      </div>
      <TierRowColorPickerModal
        open={pickerOpen}
        tier={tier}
        overrides={overrides}
        onHueChange={onHueChange}
        onReset={onReset}
        onClose={() => setOpen(false)}
      />
    </>
  )
}
