import { wikipediaSearchUrl } from '../../data/wikidataId'
import { SegmentSourceLinks } from './SegmentSourceLinks'

export interface SegmentWikipediaLinkProps {
  title: string
  url?: string | null
  qid?: string | null
  left?: number
  top?: number
  wikipediaLabel?: string
  wikidataLabel?: string
  onDismiss: () => void
}

export function SegmentWikipediaLink({
  title,
  url,
  qid,
  left,
  top,
  wikipediaLabel = 'Wikipedia',
  wikidataLabel = 'Wikidata',
  onDismiss,
}: SegmentWikipediaLinkProps) {
  const wikipediaUrl = url ?? wikipediaSearchUrl(title)
  const positioned = left != null && top != null

  return (
    <div
      className={`segment-wikipedia-offer${positioned ? '' : ' is-unpositioned'}`}
      style={positioned ? { left, top } : undefined}
      role="group"
      aria-label={`${wikipediaLabel} / ${wikidataLabel} for ${title}`}
    >
      <SegmentSourceLinks
        wikipediaUrl={wikipediaUrl}
        wikipediaLabel={wikipediaLabel}
        wikidataId={qid}
        wikidataLabel={wikidataLabel}
      />
      <button
        type="button"
        className="segment-wikipedia-dismiss"
        onClick={onDismiss}
        aria-label="Dismiss"
      >
        ×
      </button>
    </div>
  )
}
