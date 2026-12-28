import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { fetchWikipediaOverview } from '../../data/fetchWikipediaOverview'
import type { SegmentDetailEvent } from '../../data/segmentDetails'
import { isUnresolvedQidLabel, wikipediaSearchUrl } from '../../data/wikidataId'
import type { TimelineNode } from '../../data/types/timeline'
import { formatTimeRange } from '../../state/formatYear'
import { useLocale } from '../../state/hooks/useLocale'
import { DetailEventIcon, detailKindLabel } from './detailEventIcons'
import { SegmentLabelActions } from './SegmentLabelActions'
import { SegmentSourceLinks } from './SegmentSourceLinks'

const WIKI_LANG: Record<string, string> = {
  en: 'en',
  de: 'de',
  sv: 'sv',
  fr: 'fr',
  es: 'es',
}

const DRAG_TOGGLE_PX = 28

export interface SegmentInspectorSheetProps {
  node: TimelineNode
  details?: SegmentDetailEvent[]
  detailsLoading?: boolean
  onClose: () => void
  onMoreDetails: () => void
  onZoom?: () => void
  onExpand?: () => void
  onCompare?: () => void
  onOpenDetail?: (detail: SegmentDetailEvent) => void
}

export function SegmentInspectorSheet({
  node,
  details = [],
  detailsLoading = false,
  onClose,
  onMoreDetails,
  onZoom,
  onExpand,
  onCompare,
  onOpenDetail,
}: SegmentInspectorSheetProps) {
  const { locale, t } = useLocale()
  const m = t.modals.wikipedia
  const c = t.modals.common
  const wikiLang = WIKI_LANG[locale] ?? 'en'
  const [summary, setSummary] = useState<string | null>(null)
  const [wikipediaUrl, setWikipediaUrl] = useState<string | null>(wikipediaSearchUrl(node.title, wikiLang))
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(false)
  const dragRef = useRef<{ pointerId: number; startY: number; dragging: boolean } | null>(null)
  const skipHandleClickRef = useRef(false)

  useEffect(() => {
    setExpanded(false)
  }, [node.id])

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

  const datedDetails = details
    .filter((detail) => !isUnresolvedQidLabel(detail.title))
    .slice()
    .sort((a, b) => a.time_start - b.time_start || a.title.localeCompare(b.title))

  const toggleExpanded = () => setExpanded((open) => !open)

  const onHandlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    stopPlotGesture(e)
    dragRef.current = { pointerId: e.pointerId, startY: e.clientY, dragging: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onHandlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    if (Math.abs(e.clientY - drag.startY) > 8) drag.dragging = true
  }

  const onHandlePointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    dragRef.current = null
    if (!drag || drag.pointerId !== e.pointerId) return
    if (!drag.dragging) return
    skipHandleClickRef.current = true
    const dy = e.clientY - drag.startY
    if (dy < -DRAG_TOGGLE_PX) setExpanded(true)
    else if (dy > DRAG_TOGGLE_PX) setExpanded(false)
  }

  const onHandleClick = (e: MouseEvent<HTMLButtonElement>) => {
    stopPlotGesture(e)
    if (skipHandleClickRef.current) {
      skipHandleClickRef.current = false
      return
    }
    toggleExpanded()
  }

  return (
    <aside
      className={`segment-inspector-sheet${expanded ? ' is-expanded' : ' is-peek'}`}
      role="dialog"
      aria-labelledby="segment-inspector-title"
      aria-expanded={expanded}
      onPointerDown={stopPlotGesture}
      onClick={stopPlotGesture}
    >
      <button
        type="button"
        className="segment-inspector-sheet-handle"
        aria-label={expanded ? m.collapseSheet : m.expandSheet}
        aria-expanded={expanded}
        onPointerDown={onHandlePointerDown}
        onPointerMove={onHandlePointerMove}
        onPointerUp={onHandlePointerUp}
        onPointerCancel={() => {
          dragRef.current = null
        }}
        onClick={onHandleClick}
      />
      <header className="segment-inspector-sheet-head">
        <div className="segment-inspector-sheet-titles">
          {expanded ? <p className="segment-inspector-sheet-kicker">{m.briefKicker}</p> : null}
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
      <div className="segment-inspector-sheet-toolbar">
        <div className="segment-inspector-sheet-toolbar-scroll">
          <SegmentLabelActions
            onZoom={onZoom}
            onShowInfo={onMoreDetails}
            onExpandDetails={onExpand}
            onSocialStory={onCompare}
            detailsActive={datedDetails.length > 0}
            detailsLoading={detailsLoading}
          />
          <SegmentSourceLinks
            className="segment-source-links--compact"
            wikipediaUrl={wikipediaUrl}
            wikipediaLabel={m.wikipedia}
            wikidataId={node.wikidata_id}
            wikidataLabel={m.wikidata}
          />
        </div>
        <button
          type="button"
          className={`segment-inspector-sheet-details-btn${expanded ? ' is-active' : ''}`}
          aria-expanded={expanded}
          onClick={toggleExpanded}
        >
          {m.details}
        </button>
      </div>
      {expanded ? (
        <div className="segment-inspector-sheet-scroll">
          <p className={`segment-inspector-sheet-body${loading ? ' is-loading' : ''}`}>
            {loading ? m.loading : summary ?? m.empty}
          </p>
          <section className="segment-inspector-sheet-milestones" aria-label={m.milestones}>
            <h3 className="segment-inspector-sheet-milestones-kicker">{m.milestones}</h3>
            {detailsLoading && datedDetails.length === 0 ? (
              <p className="segment-inspector-sheet-body is-loading">{t.status.loadingDetails}</p>
            ) : datedDetails.length === 0 ? (
              <p className="segment-inspector-sheet-body is-loading">{m.empty}</p>
            ) : (
              <ul className="segment-inspector-sheet-milestone-list">
                {datedDetails.map((detail) => (
                  <li key={detail.id}>
                    <button
                      type="button"
                      className="segment-inspector-sheet-milestone"
                      onClick={() => onOpenDetail?.(detail)}
                    >
                      <span className="segment-inspector-sheet-milestone-icon" aria-hidden>
                        <DetailEventIcon kind={detail.kind} size={14} />
                      </span>
                      <span className="segment-inspector-sheet-milestone-copy">
                        <span className="segment-inspector-sheet-milestone-kind">
                          {detailKindLabel(detail.kind)}
                        </span>
                        <span className="segment-inspector-sheet-milestone-title">{detail.title}</span>
                      </span>
                      <span className="segment-inspector-sheet-milestone-time">
                        {formatTimeRange(detail.time_start, detail.time_end)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </aside>
  )
}
