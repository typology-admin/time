import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { ChronicleMoment } from '../../data/chronicleMoments'
import { interpolate } from '../../i18n/interpolate'
import { formatYearPlain } from '../../state/formatYear'
import { useLocale } from '../../state/hooks/useLocale'
import { useSegmentThumbnail } from '../../state/hooks/useSegmentThumbnail'
import {
  chronicleKindLabel,
  formatChronicleMomentDate,
  type ChronicleIdea,
  type ChronicleOffset,
} from './chronicleIdea'

const OFFSETS: ChronicleOffset[] = [1, 10, 100]

function ChronicleMomentThumb({ moment }: { moment: ChronicleMoment }) {
  const fallbackUrl = useSegmentThumbnail(moment.thumbnailUrl ? null : moment.wikidata_id, moment.title)
  const src = moment.thumbnailUrl ?? fallbackUrl

  if (!src) {
    return (
      <span className="timeline-chronicles-moment-thumb timeline-chronicles-moment-thumb--placeholder" aria-hidden>
        {moment.title.charAt(0).toUpperCase()}
      </span>
    )
  }

  return (
    <img
      className="timeline-chronicles-moment-thumb"
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
    />
  )
}

export interface ChroniclesModalProps {
  open: boolean
  idea: ChronicleIdea | null
  loading?: boolean
  error?: string | null
  selectedOffset: ChronicleOffset
  onClose: () => void
  onSelectOffset: (offset: ChronicleOffset) => void
  onPreview: () => void
  onCopyLink: () => void
  onExportImage: () => void
  onOpenMoment: (moment: ChronicleMoment) => void
}

export function ChroniclesModal({
  open,
  idea,
  loading = false,
  error = null,
  selectedOffset,
  onClose,
  onSelectOffset,
  onPreview,
  onCopyLink,
  onExportImage,
  onOpenMoment,
}: ChroniclesModalProps) {
  const { locale, t } = useLocale()
  const m = t.modals.chronicles
  const c = t.modals.common

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open || !idea) return null

  const focusRange = `${formatYearPlain(idea.viewport.timeMin)}–${formatYearPlain(idea.viewport.timeMax)}`

  return createPortal(
    <div className="timeline-modal-root" role="presentation" onClick={onClose}>
      <div
        className="timeline-glass-panel timeline-chronicles-panel"
        role="dialog"
        aria-labelledby="timeline-chronicles-title"
        aria-describedby="timeline-chronicles-desc"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="timeline-modal-header">
          <div>
            <h2 id="timeline-chronicles-title" className="timeline-modal-title">
              {m.title}
            </h2>
            <p className="timeline-modal-kicker">{m.kicker}</p>
          </div>
        </header>

        <div className="timeline-modal-scroll timeline-chronicles-scroll">
          <div
            className="timeline-modal-segment"
            role="tablist"
            aria-label={m.offsetLabel}
          >
            {OFFSETS.map((offset) => (
              <button
                key={offset}
                type="button"
                role="tab"
                aria-selected={selectedOffset === offset}
                className={`timeline-modal-segment-btn${selectedOffset === offset ? ' is-active' : ''}`}
                onClick={() => onSelectOffset(offset)}
              >
                {offset === 1 ? m.offsetOneYear : offset === 10 ? m.offsetTenYears : m.offsetHundredYears}
              </button>
            ))}
          </div>

          <section className="timeline-modal-hero" aria-labelledby="timeline-chronicles-desc">
            <h3 id="timeline-chronicles-desc" className="timeline-modal-headline">
              {idea.headline}
            </h3>
            <p className="timeline-modal-body">{idea.subhead}</p>
          </section>

          <section className="timeline-chronicles-highlights" aria-label={m.cardPreviewAria}>
            {loading ? (
              <p className="timeline-modal-empty">{m.loadingHighlights}</p>
            ) : error ? (
              <p className="timeline-modal-empty">{m.loadError}</p>
            ) : idea.moments.length > 0 ? (
              <ul className="timeline-chronicles-highlight-list">
                {idea.moments.map((moment) => (
                  <li key={moment.id}>
                    <button
                      type="button"
                      className="timeline-chronicles-moment-link"
                      onClick={() => onOpenMoment(moment)}
                    >
                      <ChronicleMomentThumb moment={moment} />
                      <span className="timeline-chronicles-moment-body">
                        <span className="timeline-chronicles-moment-kind">
                          {chronicleKindLabel(moment.kind, m.momentKinds)}
                        </span>
                        <span className="timeline-chronicles-moment-title">{moment.title}</span>
                        {moment.description && moment.description !== moment.title ? (
                          <span className="timeline-chronicles-moment-desc">{moment.description}</span>
                        ) : null}
                        <span className="timeline-chronicles-moment-meta">
                          {formatChronicleMomentDate(moment, locale, m.yearOnly)}
                          {moment.parentTitle !== moment.title ? ` · ${moment.parentTitle}` : ''}
                        </span>
                        <span className="timeline-chronicles-moment-action">
                          {moment.catalogNodeId ? m.viewOnTimeline : m.viewOnWikipedia}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="timeline-modal-empty">
                {interpolate(m.noHighlights, {
                  date: idea.dateLabel,
                  year: formatYearPlain(idea.calendarYear),
                })}
              </p>
            )}
            <p className="timeline-modal-caption">
              {focusRange} · time.typology.network
            </p>
          </section>

          <aside className="timeline-modal-inset">
            <span className="timeline-modal-inset-label">{m.focusWindow}</span>
            <p className="timeline-modal-inset-value">{focusRange}</p>
            <p className="timeline-modal-inset-note">{m.anchorNote}</p>
          </aside>
        </div>

        <footer className="timeline-modal-actions timeline-confirm-actions">
          <button type="button" className="timeline-nav-btn timeline-confirm-btn" onClick={onClose}>
            {c.close}
          </button>
          <button type="button" className="timeline-nav-btn timeline-confirm-btn" onClick={onPreview}>
            {m.previewViewport}
          </button>
          <button type="button" className="timeline-nav-btn timeline-confirm-btn" onClick={onExportImage}>
            {m.exportImage}
          </button>
          <button
            type="button"
            className="timeline-nav-btn timeline-confirm-btn timeline-confirm-btn--primary"
            onClick={onCopyLink}
          >
            {m.copyShareLink}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}
