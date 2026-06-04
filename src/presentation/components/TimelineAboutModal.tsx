import { useEffect, useRef } from 'react'

export interface TimelineAboutModalProps {
  open: boolean
  onClose: () => void
}

export function TimelineAboutModal({ open, onClose }: TimelineAboutModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="timeline-modal-root" role="presentation" onClick={onClose}>
      <div
        ref={panelRef}
        className="timeline-glass-panel timeline-about-panel"
        role="dialog"
        aria-labelledby="timeline-about-title"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="timeline-glass-panel-header">
          <h2 id="timeline-about-title" className="timeline-nav-title">
            About time
          </h2>
          <button
            type="button"
            className="timeline-nav-dock-collapse"
            onClick={onClose}
            aria-label="Close about"
            title="Close"
          >
            ×
          </button>
        </div>
        <div className="timeline-about-body">
          <p>
            Seamless zoom from deep (logarithmic) time to human (linear) history on{' '}
            <a href="https://time.typology.network" target="_blank" rel="noopener noreferrer">
              time.typology.network
            </a>
            .
          </p>
          <p>
            Drag to pan, scroll to zoom between scales, and double-click a segment to expand
            details. Double-click again on an expanded segment to open its Wikipedia article.
          </p>
          <p>
            Data blends a global Wikidata mesh with demo catalog events. Five LOD tiers load
            cumulatively as you zoom in.
          </p>
        </div>
      </div>
    </div>
  )
}
