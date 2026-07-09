import type { MouseEvent, PointerEvent } from 'react'

function stop(e: MouseEvent | PointerEvent) {
  e.stopPropagation()
}

export interface SegmentLabelActionsProps {
  onZoom?: () => void
  onShowInfo?: () => void
  onExpandDetails?: () => void
  onExpandRelations?: () => void
  detailsActive?: boolean
  detailsLoading?: boolean
  relationsActive?: boolean
}

export function SegmentLabelActions({
  onZoom,
  onShowInfo,
  onExpandDetails,
  onExpandRelations,
  detailsActive = false,
  detailsLoading = false,
  relationsActive = false,
}: SegmentLabelActionsProps) {
  if (!onZoom && !onShowInfo && !onExpandDetails && !onExpandRelations) return null

  return (
    <div className="segment-label-actions" role="group" aria-label="Segment actions">
      {onZoom ? (
        <button
          type="button"
          className="segment-label-action-btn"
          aria-label="Zoom to segment"
          title="Zoom to segment"
          onPointerDown={stop}
          onClick={(e) => {
            stop(e)
            onZoom()
          }}
        >
          <IconZoom />
        </button>
      ) : null}
      {onShowInfo ? (
        <button
          type="button"
          className="segment-label-action-btn"
          aria-label="Show overview"
          title="Show overview"
          onPointerDown={stop}
          onClick={(e) => {
            stop(e)
            onShowInfo()
          }}
        >
          <IconInfo />
        </button>
      ) : null}
      {onExpandDetails ? (
        <button
          type="button"
          className={`segment-label-action-btn${detailsActive ? ' is-active' : ''}${detailsLoading ? ' is-loading' : ''}`}
          aria-label={detailsLoading ? 'Loading details' : 'Expand details'}
          title={detailsLoading ? 'Loading details…' : 'Expand details'}
          onPointerDown={stop}
          onClick={(e) => {
            stop(e)
            onExpandDetails()
          }}
        >
          {detailsLoading ? <IconLoadingSpinner /> : <IconExpandDetails />}
        </button>
      ) : null}
      {onExpandRelations ? (
        <button
          type="button"
          className={`segment-label-action-btn${relationsActive ? ' is-active' : ''}`}
          aria-label="Expand related"
          title="Expand related"
          onPointerDown={stop}
          onClick={(e) => {
            stop(e)
            onExpandRelations()
          }}
        >
          <IconExpandRelations />
        </button>
      ) : null}
    </div>
  )
}

function IconZoom() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M4 8V4h4M4 16v4h4M16 4h4v4M20 16v4h-4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="8" y="8" width="8" height="8" rx="1.5" />
    </svg>
  )
}

function IconInfo() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" strokeLinecap="round" />
    </svg>
  )
}

/** Material Symbols “expand” (Apache-2.0), stroke adaptation for segment actions. */
function IconExpandDetails() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M4 4h16" strokeLinecap="round" />
      <path d="M8 11l4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 11v2" strokeLinecap="round" />
      <path d="M8 13l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 20h16" strokeLinecap="round" />
    </svg>
  )
}

function IconLoadingSpinner() {
  return (
    <svg
      className="segment-label-action-spinner"
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <circle cx="12" cy="12" r="8" opacity="0.25" />
      <path d="M20 12a8 8 0 0 0-8-8" strokeLinecap="round" />
    </svg>
  )
}

function IconExpandRelations() {
  return (
    <svg width="12" height="12" viewBox="0 0 448 512" fill="currentColor" aria-hidden>
      <path d="M80 104a24 24 0 1 0 0-48 24 24 0 1 0 0 48zm80-24c0 32.8-19.7 61-48 73.3l0 70.7 176 0c26.5 0 48-21.5 48-48l0-22.7c-28.3-12.3-48-40.5-48-73.3 0-44.2 35.8-80 80-80s80 35.8 80 80c0 32.8-19.7 61-48 73.3l0 22.7c0 61.9-50.1 112-112 112l-176 0 0 70.7c28.3 12.3 48 40.5 48 73.3 0 44.2-35.8 80-80 80S0 476.2 0 432c0-32.8 19.7-61 48-73.3l0-205.3C19.7 141 0 112.8 0 80 0 35.8 35.8 0 80 0s80 35.8 80 80zm232 0a24 24 0 1 0 -48 0 24 24 0 1 0 48 0zM80 456a24 24 0 1 0 0-48 24 24 0 1 0 0 48z" />
    </svg>
  )
}
