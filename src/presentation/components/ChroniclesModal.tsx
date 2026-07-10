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
        <div className="timeline-glass-panel-header">
          <h2 id="timeline-chronicles-title" className="timeline-nav-title">
            {m.title}
          </h2>
        </div>
        <div className="timeline-chronicles-scroll">
          <p className="timeline-chronicles-kicker">{m.kicker}</p>
          <div className="timeline-chronicles-offsets" role="tablist" aria-label={m.offsetLabel}>
            {OFFSETS.map((offset) => (
              <button
                key={offset}
                type="button"
                role="tab"
                aria-selected={selectedOffset === offset}
                className={`timeline-chronicles-offset${selectedOffset === offset ? ' is-active' : ''}`}
                onClick={() => onSelectOffset(offset)}
              >
                {offset === 1 ? m.offsetOneYear : offset === 10 ? m.offsetTenYears : m.offsetHundredYears}
              </button>
            ))}
          </div>
          <p id="timeline-chronicles-desc" className="timeline-chronicles-headline">
            {idea.headline}
          </p>
          <p className="timeline-chronicles-body">{idea.subhead}</p>

          <div className="timeline-chronicles-card" aria-label={m.cardPreviewAria}>
            <p className="timeline-chronicles-card-kicker">{m.cardKicker}</p>
            <p className="timeline-chronicles-card-headline">{idea.headline}</p>
            {loading ? (
              <p className="timeline-chronicles-empty">{m.loadingHighlights}</p>
            ) : error ? (
              <p className="timeline-chronicles-empty">{m.loadError}</p>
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
                        <strong>{moment.title}</strong>
                        {moment.description && moment.description !== moment.title ? (
                          <span className="timeline-chronicles-moment-desc">{moment.description}</span>
                        ) : null}
                        <span>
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
              <p className="timeline-chronicles-empty">
                {interpolate(m.noHighlights, {
                  date: idea.dateLabel,
                  year: formatYearPlain(idea.calendarYear),
                })}
              </p>
            )}
            <p className="timeline-chronicles-card-foot">
              {formatYearPlain(idea.viewport.timeMin)}–{formatYearPlain(idea.viewport.timeMax)} · time.typology.network
            </p>
          </div>

          <div className="timeline-chronicles-window">
            <span className="timeline-chronicles-window-label">{m.focusWindow}</span>
            <strong>
              {formatYearPlain(idea.viewport.timeMin)}–{formatYearPlain(idea.viewport.timeMax)}
            </strong>
            <span className="timeline-chronicles-window-note">{m.anchorNote}</span>
          </div>
        </div>

        <div className="timeline-confirm-actions">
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
        </div>
      </div>
    </div>,
    document.body,
  )
}
