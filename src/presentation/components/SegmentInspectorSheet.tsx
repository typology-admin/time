import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { fetchWikipediaOverview } from '../../data/fetchWikipediaOverview'
import type { SegmentDetailEvent } from '../../data/segmentDetails'
import { wikipediaSearchUrl } from '../../data/wikidataId'
import type { TimelineNode } from '../../data/types/timeline'
import { formatTimeRange } from '../../state/formatYear'
import { useLocale } from '../../state/hooks/useLocale'
import { detailKindLabel, DetailEventIcon } from './detailEventIcons'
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
  onClose: () => void
  onZoom?: () => void
  onShowInfo?: () => void
  onExpandDetails?: () => void
  onExpandRelations?: () => void
  onSocialStory?: () => void
  detailsActive?: boolean
  detailsLoading?: boolean
  relationsActive?: boolean
  milestones?: SegmentDetailEvent[]
  milestonesLoading?: boolean
  onRequestMilestones?: () => void
}

export function SegmentInspectorSheet({
  node,
  onClose,
  onZoom,
  onShowInfo,
  onExpandDetails,
  onExpandRelations,
  onSocialStory,
  detailsActive = false,
  detailsLoading = false,
  relationsActive = false,
  milestones = [],
  milestonesLoading = false,
  onRequestMilestones,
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
    if (!expanded) return
    onRequestMilestones?.()
  }, [expanded, node.id, onRequestMilestones])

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
            onShowInfo={onShowInfo}
            onExpandDetails={onExpandDetails}
            onExpandRelations={onExpandRelations}
            onSocialStory={onSocialStory}
            detailsActive={detailsActive}
            detailsLoading={detailsLoading}
            relationsActive={relationsActive}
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
            {milestonesLoading && milestones.length === 0 ? (
              <p className="segment-inspector-sheet-body is-loading">{t.status.loadingDetails}</p>
            ) : milestones.length === 0 ? (
              <p className="segment-inspector-sheet-body is-loading">{m.empty}</p>
            ) : (
              <ul className="segment-inspector-sheet-milestone-list">
                {milestones.map((event) => (
                  <li key={event.id} className="segment-inspector-sheet-milestone">
                    <span className="segment-inspector-sheet-milestone-icon" aria-hidden>
                      <DetailEventIcon kind={event.kind} size={13} />
                    </span>
                    <span className="segment-inspector-sheet-milestone-copy">
                      <span className="segment-inspector-sheet-milestone-kind">
                        {detailKindLabel(event.kind)}
                      </span>
                      <span className="segment-inspector-sheet-milestone-title">{event.title}</span>
                    </span>
                    <span className="segment-inspector-sheet-milestone-time">
                      {formatTimeRange(event.time_start, event.time_end)}
                    </span>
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
