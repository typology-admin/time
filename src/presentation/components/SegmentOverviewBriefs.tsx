import { useEffect, useState, type MouseEvent, type PointerEvent } from 'react'
import { fetchWikipediaOverview, type WikipediaOverview } from '../../data/fetchWikipediaOverview'
import { wikipediaSearchUrl } from '../../data/wikidataId'
import { formatTimeRange } from '../../state/formatYear'
import { useLocale } from '../../state/hooks/useLocale'
import { SegmentSourceLinks } from './SegmentSourceLinks'

export interface SegmentOverviewBrief {
  nodeId: string
  title: string
  qid: string | null
  timeStart: number
  timeEnd: number
  left: number
  top: number
}

export interface SegmentOverviewBriefsProps {
  briefs: SegmentOverviewBrief[]
  onDismiss: (nodeId: string) => void
  onMoreDetails: (brief: SegmentOverviewBrief) => void
}

const WIKI_LANG: Record<string, string> = {
  en: 'en',
  de: 'de',
  sv: 'sv',
  fr: 'fr',
  es: 'es',
}

function stopPlotGesture(e: MouseEvent | PointerEvent) {
  e.stopPropagation()
}

function briefSummary(overview: WikipediaOverview | null, empty: string): string {
  if (!overview) return ''
  if (overview.description?.trim()) return overview.description.trim()
  if (overview.extract?.trim()) {
    const text = overview.extract.trim()
    return text.length <= 180 ? text : `${text.slice(0, 177)}…`
  }
  if (overview.facts.length) {
    return overview.facts
      .slice(0, 2)
      .map((f) => f.value)
      .join(' · ')
  }
  return empty
}

function SegmentOverviewBriefCard({
  brief,
  stackIndex,
  onDismiss,
  onMoreDetails,
}: {
  brief: SegmentOverviewBrief
  stackIndex: number
  onDismiss: () => void
  onMoreDetails: () => void
}) {
  const { locale, t } = useLocale()
  const m = t.modals.wikipedia
  const c = t.modals.common
  const [overview, setOverview] = useState<WikipediaOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    setOverview(null)
    const wikiLang = WIKI_LANG[locale] ?? 'en'
    void fetchWikipediaOverview(brief.qid, brief.title, wikiLang)
      .then((result) => {
        if (!cancelled) setOverview(result)
      })
      .catch(() => {
        if (!cancelled) setError(m.loadError)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [brief.qid, brief.title, locale, m.loadError])

  const displayTitle = overview?.title ?? brief.title
  const summary = loading ? null : error ? error : briefSummary(overview, m.empty)

  return (
    <div
      className="segment-overview-brief"
      style={{
        left: brief.left,
        top: brief.top,
        zIndex: 26 + stackIndex,
      }}
      onPointerDown={stopPlotGesture}
      onClick={stopPlotGesture}
    >
      <div className="segment-overview-brief-inner">
        <header className="segment-overview-brief-head">
          <div className="segment-overview-brief-titles">
            <p className="segment-overview-brief-kicker">{m.briefKicker}</p>
            <h3 className="segment-overview-brief-title">{displayTitle}</h3>
            <p className="segment-overview-brief-span">
              {formatTimeRange(brief.timeStart, brief.timeEnd)}
            </p>
          </div>
          <button
            type="button"
            className="segment-overview-brief-close"
            aria-label={c.close}
            title={c.close}
            onClick={onDismiss}
          >
            ×
          </button>
        </header>
        <p
          className={`segment-overview-brief-body${error ? ' is-error' : ''}${loading ? ' is-loading' : ''}`}
        >
          {loading ? m.loading : summary}
        </p>
        <footer className="segment-overview-brief-actions">
          <SegmentSourceLinks
            wikipediaUrl={overview?.wikipediaUrl ?? wikipediaSearchUrl(brief.title, WIKI_LANG[locale] ?? 'en')}
            wikipediaLabel={m.wikipedia}
            wikidataId={brief.qid}
            wikidataLabel={m.wikidata}
          />
          <button
            type="button"
            className="timeline-nav-btn segment-overview-brief-more"
            onClick={onMoreDetails}
            disabled={loading}
          >
            {m.moreDetails}
          </button>
        </footer>
      </div>
    </div>
  )
}

export function SegmentOverviewBriefs({ briefs, onDismiss, onMoreDetails }: SegmentOverviewBriefsProps) {
  if (!briefs.length) return null

  return (
    <>
      {briefs.map((brief, index) => (
        <SegmentOverviewBriefCard
          key={brief.nodeId}
          brief={brief}
          stackIndex={index}
          onDismiss={() => onDismiss(brief.nodeId)}
          onMoreDetails={() => onMoreDetails(brief)}
        />
      ))}
    </>
  )
}
