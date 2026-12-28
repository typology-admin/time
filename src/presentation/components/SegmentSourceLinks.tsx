import { normalizeWikidataQid, wikidataEntityUrl } from '../../data/wikidataId'

export interface SegmentSourceLinksProps {
  wikipediaUrl: string | null
  wikipediaLabel: string
  wikidataId?: string | null
  wikidataLabel: string
  className?: string
}

export function SegmentSourceLinks({
  wikipediaUrl,
  wikipediaLabel,
  wikidataId,
  wikidataLabel,
  className = '',
}: SegmentSourceLinksProps) {
  const qid = normalizeWikidataQid(wikidataId)
  const wikidataHref = qid ? wikidataEntityUrl(qid) : null
  if (!wikipediaUrl && !wikidataHref) return null

  return (
    <div className={`segment-source-links${className ? ` ${className}` : ''}`} role="group">
      {wikipediaUrl ? (
        <a
          href={wikipediaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="segment-source-link segment-source-link--primary"
          aria-label={wikipediaLabel}
        >
          {wikipediaLabel}
        </a>
      ) : null}
      {wikidataHref ? (
        <a
          href={wikidataHref}
          target="_blank"
          rel="noopener noreferrer"
          className="segment-source-link"
          aria-label={wikidataLabel}
        >
          {wikidataLabel}
        </a>
      ) : null}
    </div>
  )
}
