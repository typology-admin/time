import { useEffect, useState, type MouseEvent, type PointerEvent } from 'react'
import { fetchWikipediaOverview } from '../../data/fetchWikipediaOverview'
import { wikipediaSearchUrl } from '../../data/wikidataId'
import type { TimelineNode } from '../../data/types/timeline'
import { formatTimeRange } from '../../state/formatYear'
import { useLocale } from '../../state/hooks/useLocale'
import { SegmentSourceLinks } from './SegmentSourceLinks'

const WIKI_LANG: Record<string, string> = {
  en: 'en',
  de: 'de',
  sv: 'sv',
  fr: 'fr',
  es: 'es',
}

export interface SegmentInspectorSheetProps {
  node: TimelineNode
  onClose: () => void
  onMoreDetails: () => void
}

export function SegmentInspectorSheet({ node, onClose, onMoreDetails }: SegmentInspectorSheetProps) {
  const { locale, t } = useLocale()
  const m = t.modals.wikipedia
  const c = t.modals.common
  const wikiLang = WIKI_LANG[locale] ?? 'en'
  const [summary, setSummary] = useState<string | null>(null)
  const [wikipediaUrl, setWikipediaUrl] = useState<string | null>(wikipediaSearchUrl(node.title, wikiLang))
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setSummary(null)
    setWikipediaUrl(wikipediaSearchUrl(node.title, wikiLang))
    void fetchWikipediaOverview(node.wikidata_id, node.title, wikiLang)
      .then((overview) => {
        if (cancelled) return
        const text = overview.description?.trim() || overview.extract?.trim() || null
        setSummary(text && text.length > 220 ? `${text.slice(0, 217)}…` : text)
        setWikipediaUrl(overview.wikipediaUrl ?? wikipediaSearchUrl(node.title, wikiLang))
      })
      .catch(() => {
        if (!cancelled) setSummary(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [node.id, node.title, node.wikidata_id, wikiLang])

  const stopPlotGesture = (e: MouseEvent | PointerEvent) => {
    e.stopPropagation()
  }

  return (
    <aside
      className="segment-inspector-sheet"
      role="dialog"
      aria-labelledby="segment-inspector-title"
      onPointerDown={stopPlotGesture}
      onClick={stopPlotGesture}
    >
      <div className="segment-inspector-sheet-handle" aria-hidden />
      <header className="segment-inspector-sheet-head">
        <div className="segment-inspector-sheet-titles">
          <p className="segment-inspector-sheet-kicker">{m.briefKicker}</p>
          <h2 id="segment-inspector-title" className="segment-inspector-sheet-title">
            {node.title}
          </h2>
          <p className="segment-inspector-sheet-span">{formatTimeRange(node.time_start, node.time_end)}</p>
        </div>
        <button
          type="button"
          className="segment-inspector-sheet-close"
          aria-label={c.close}
          onClick={onClose}
        >
          ×
        </button>
      </header>
      <p className={`segment-inspector-sheet-body${loading ? ' is-loading' : ''}`}>
        {loading ? m.loading : summary ?? m.empty}
      </p>
      <footer className="segment-inspector-sheet-actions">
        <SegmentSourceLinks
          wikipediaUrl={wikipediaUrl}
          wikipediaLabel={m.wikipedia}
          wikidataId={node.wikidata_id}
          wikidataLabel={m.wikidata}
        />
        <button type="button" className="timeline-nav-btn timeline-nav-btn--primary" onClick={onMoreDetails}>
          {m.moreDetails}
        </button>
      </footer>
    </aside>
  )
}
