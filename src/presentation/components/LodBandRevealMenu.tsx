import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import type { LodBand } from '../../data/types/lodBand'
import type { LodTier } from '../../data/types/timeline'
import type { TierRowLayoutMode } from '../../state/tierRowLayout'
import { LodBandRevealPanel } from './LodBandRevealPanel'

export interface LodBandRevealMenuProps {
  bands: LodBand[]
  displayTiers: LodTier[]
  anchorRect: DOMRect
  ignoreRef?: RefObject<HTMLElement | null>
  rowLayoutMode: TierRowLayoutMode
  onRowLayoutModeChange: (mode: TierRowLayoutMode) => void
  annotationsVisible: boolean
  onToggleAnnotationsVisible: () => void
  onRevealBand: (bandId: LodTier) => void
  onClose: () => void
}

export function LodBandRevealMenu({
  bands,
  displayTiers,
  anchorRect,
  ignoreRef,
  rowLayoutMode,
  onRowLayoutModeChange,
  annotationsVisible,
  onToggleAnnotationsVisible,
  onRevealBand,
  onClose,
}: LodBandRevealMenuProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ top: 0, left: 0 })

  useLayoutEffect(() => {
    const panel = panelRef.current
    const margin = 8
    const panelW = panel?.offsetWidth ?? 260
    const panelH = panel?.offsetHeight ?? 280
    let top = anchorRect.top
    let left = anchorRect.right + margin

    if (left + panelW > window.innerWidth - margin) {
      left = Math.max(margin, anchorRect.left - panelW - margin)
    }
    if (top + panelH > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - panelH - margin)
    }

    setPosition({ top, left })
  }, [anchorRect, bands, displayTiers])

  useEffect(() => {
    const onDocPointer = (e: PointerEvent) => {
      const target = e.target as Node
      if (panelRef.current?.contains(target)) return
      if (ignoreRef?.current?.contains(target)) return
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
  }, [onClose, ignoreRef])

  return createPortal(
    <div
      ref={panelRef}
      className="tier-filter-menu tier-lod-bands-menu"
      style={{ top: position.top, left: position.left }}
      role="dialog"
      aria-label="Row and scale band settings"
      onClick={(e) => e.stopPropagation()}
    >
      <LodBandRevealPanel
        bands={bands}
        displayTiers={displayTiers}
        onRevealBand={onRevealBand}
        rowLayoutMode={rowLayoutMode}
        onRowLayoutModeChange={onRowLayoutModeChange}
        annotationsVisible={annotationsVisible}
        onToggleAnnotationsVisible={onToggleAnnotationsVisible}
      />
    </div>,
    document.body,
  )
}
