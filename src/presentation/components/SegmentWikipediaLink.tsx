export interface SegmentWikipediaLinkProps {
  title: string
  url: string
  left: number
  top: number
  onDismiss: () => void
}

export function SegmentWikipediaLink({
  title,
  url,
  left,
  top,
  onDismiss,
}: SegmentWikipediaLinkProps) {
  return (
    <div
      className="segment-wikipedia-offer"
      style={{ left, top }}
      role="group"
      aria-label={`Wikipedia link for ${title}`}
    >
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="segment-wikipedia-link"
      >
        Wikipedia
      </a>
      <button
        type="button"
        className="segment-wikipedia-dismiss"
        onClick={onDismiss}
        aria-label="Dismiss Wikipedia link"
      >
        ×
      </button>
    </div>
  )
}
