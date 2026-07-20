import type { MouseEvent, PointerEvent } from 'react'

function stop(e: MouseEvent | PointerEvent) {
  e.stopPropagation()
}

export interface SegmentLabelActionsProps {
  onZoom?: () => void
  onShowInfo?: () => void
  onExpandDetails?: () => void
  onExpandRelations?: () => void
  onSocialStory?: () => void
  detailsActive?: boolean
  detailsLoading?: boolean
  relationsActive?: boolean
}

export function SegmentLabelActions({
  onZoom,
  onShowInfo,
  onExpandDetails,
  onExpandRelations,
  onSocialStory,
  detailsActive = false,
  detailsLoading = false,
  relationsActive = false,
}: SegmentLabelActionsProps) {
  if (!onZoom && !onShowInfo && !onExpandDetails && !onExpandRelations && !onSocialStory) return null

  return (
    <div className="segment-label-actions" role="group" aria-label="Segment actions">
      {onZoom ? (
        <button
          type="button"
          className="segment-label-action-btn"
          aria-label="Center on segment"
          title="Center on segment"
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
      {onSocialStory ? (
        <button
          type="button"
          className="segment-label-action-btn"
          aria-label="Create social story"
          title="Create social story"
          onPointerDown={stop}
          onClick={(e) => {
            stop(e)
            onSocialStory()
          }}
        >
          <IconShare />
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

function IconExpandDetails() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M15 3h6v6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 21H3v-6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21 3l-7 7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 21l7-7" strokeLinecap="round" strokeLinejoin="round" />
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
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="5" cy="12" r="2" />
      <circle cx="19" cy="5" r="2" />
      <circle cx="19" cy="19" r="2" />
      <path d="M7 11l10-5M7 13l10 5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconShare() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="5" y="5" width="11" height="14" rx="1.5" />
      <rect x="9" y="8" width="11" height="14" rx="1.5" />
    </svg>
  )
}
