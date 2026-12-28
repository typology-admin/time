import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { fetchWikipediaOverview, type WikipediaOverview } from '../../data/fetchWikipediaOverview'
import { wikipediaSearchUrl } from '../../data/wikidataId'
import { formatTimeRange } from '../../state/formatYear'
import { useLocale } from '../../state/hooks/useLocale'
import { SegmentSourceLinks } from './SegmentSourceLinks'

export interface WikipediaConfirmModalProps {
  open: boolean
  title: string
  qid: string | null
  timeStart?: number
  timeEnd?: number
  onConfirm: (url: string) => void
  onCancel: () => void
}

const WIKI_LANG: Record<string, string> = {
  en: 'en',
  de: 'de',
  sv: 'sv',
  fr: 'fr',
  es: 'es',
}

export function WikipediaConfirmModal({
  open,
  title,
  qid,
  timeStart,
  timeEnd,
  onConfirm,
  onCancel,
}: WikipediaConfirmModalProps) {
  const { locale, t } = useLocale()
  const m = t.modals.wikipedia
  const c = t.modals.common
  const [overview, setOverview] = useState<WikipediaOverview | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) {
      setOverview(null)
      setError(null)
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    const wikiLang = WIKI_LANG[locale] ?? 'en'
    void fetchWikipediaOverview(qid, title, wikiLang)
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
  }, [open, qid, title, locale, m.loadError])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  if (!open) return null

  const displayTitle = overview?.title ?? title
  const hasTimes =
    typeof timeStart === 'number' &&
    typeof timeEnd === 'number' &&
    Number.isFinite(timeStart) &&
    Number.isFinite(timeEnd)

  return createPortal(
    <div className="timeline-modal-root" role="presentation" onClick={onCancel}>
      <div
        className="timeline-glass-panel timeline-wikipedia-overview-panel"
        role="dialog"
        aria-labelledby="wikipedia-overview-title"
        aria-describedby="wikipedia-overview-desc"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="timeline-modal-header">
          <div>
            <h2 id="wikipedia-overview-title" className="timeline-modal-title">
              {displayTitle}
            </h2>
            <p className="timeline-modal-kicker">{m.kicker}</p>
          </div>
        </header>

        <div className="timeline-modal-scroll timeline-wikipedia-overview-scroll">
          {hasTimes ? (
            <p className="timeline-wikipedia-overview-span">
              {m.timelineSpan} {formatTimeRange(timeStart!, timeEnd!)}
            </p>
          ) : null}

          {loading ? (
            <p className="timeline-wikipedia-overview-loading" id="wikipedia-overview-desc">
              {m.loading}
            </p>
          ) : error ? (
            <p className="timeline-wikipedia-overview-error" id="wikipedia-overview-desc">
              {error}
            </p>
          ) : (
            <>
              {overview?.imageUrl ? (
                <div className="timeline-wikipedia-overview-media">
                  <img src={overview.imageUrl} alt="" />
                </div>
              ) : null}

              {overview?.description ? (
                <p className="timeline-wikipedia-overview-lead" id="wikipedia-overview-desc">
                  {overview.description}
                </p>
              ) : null}

              {overview?.facts.length ? (
                <dl className="timeline-wikipedia-overview-facts">
                  {overview.facts.map((fact) => (
                    <div key={`${fact.label}-${fact.value}`} className="timeline-wikipedia-overview-fact">
                      <dt>{fact.label}</dt>
                      <dd>{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}

              {overview?.extract ? (
                <p className="timeline-wikipedia-overview-extract">{overview.extract}</p>
              ) : !overview?.description && !overview?.facts.length ? (
                <p className="timeline-wikipedia-overview-empty" id="wikipedia-overview-desc">
                  {m.empty}
                </p>
              ) : null}
            </>
          )}
        </div>

        <footer className="timeline-modal-actions timeline-confirm-actions">
          <button type="button" className="timeline-nav-btn timeline-confirm-btn" onClick={onCancel}>
            {c.close}
          </button>
          <SegmentSourceLinks
            wikipediaUrl={
              overview?.wikipediaUrl ?? wikipediaSearchUrl(title, WIKI_LANG[locale] ?? 'en')
            }
            wikipediaLabel={m.wikipedia}
            wikidataId={qid}
            wikidataLabel={m.wikidata}
          />
          <button
            type="button"
            className="timeline-nav-btn timeline-confirm-btn timeline-confirm-btn--primary"
            onClick={() => {
              const url =
                overview?.wikipediaUrl ?? wikipediaSearchUrl(title, WIKI_LANG[locale] ?? 'en')
              onConfirm(url)
            }}
            disabled={loading}
          >
            {m.open}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}
