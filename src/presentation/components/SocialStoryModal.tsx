import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { fetchWikidataImageUrl } from '../../data/fetchWikidataMedia'
import { formatTimeRange, formatYearPlain } from '../../state/formatYear'
import { useLocale } from '../../state/hooks/useLocale'
import type { TimelineNode } from '../../data/types/timeline'
import type { SocialStoryIdea } from './socialStoryIdea'

export interface SocialStoryModalProps {
  open: boolean
  idea: SocialStoryIdea | null
  companionOptions: TimelineNode[]
  customHeadline: string
  onClose: () => void
  onHeadlineChange: (value: string) => void
  onCompanionChange: (nodeId: string | null) => void
  onPreview: () => void
  onCopyLink: () => void
  onExportImage: (images: { primary: string | null; companion: string | null }) => void
}

export function SocialStoryModal({
  open,
  idea,
  companionOptions,
  customHeadline,
  onClose,
  onHeadlineChange,
  onCompanionChange,
  onPreview,
  onCopyLink,
  onExportImage,
}: SocialStoryModalProps) {
  const { t } = useLocale()
  const m = t.modals.socialStory
  const c = t.modals.common
  const [primaryImage, setPrimaryImage] = useState<string | null>(null)
  const [companionImage, setCompanionImage] = useState<string | null>(null)
  const [primaryImageOverride, setPrimaryImageOverride] = useState('')
  const [companionImageOverride, setCompanionImageOverride] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!open || !idea) return
    let cancelled = false
    setPrimaryImage(null)
    setCompanionImage(null)
    setPrimaryImageOverride('')
    setCompanionImageOverride('')
    const load = async () => {
      const [primary, companion] = await Promise.all([
        idea.primary.wikidata_id ? fetchWikidataImageUrl(idea.primary.wikidata_id, 360) : Promise.resolve(null),
        idea.companion?.wikidata_id ? fetchWikidataImageUrl(idea.companion.wikidata_id, 360) : Promise.resolve(null),
      ])
      if (!cancelled) {
        setPrimaryImage(primary)
        setCompanionImage(companion)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [open, idea, reloadTick])

  if (!open || !idea) return null

  const displayedPrimaryImage = primaryImageOverride.trim() || primaryImage
  const displayedCompanionImage = companionImageOverride.trim() || companionImage
  const openGoogleImageSearch = (title: string) => {
    window.open(
      `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(title)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  return createPortal(
    <div className="timeline-modal-root" role="presentation" onClick={onClose}>
      <div
        className="timeline-glass-panel timeline-social-story-panel"
        role="dialog"
        aria-labelledby="timeline-social-story-title"
        aria-describedby="timeline-social-story-desc"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="timeline-modal-header">
          <div>
            <h2 id="timeline-social-story-title" className="timeline-modal-title">
              {m.title}
            </h2>
            <p className="timeline-modal-kicker">{m.kicker}</p>
          </div>
        </header>
        <div className="timeline-modal-scroll timeline-modal-scroll--hidden-bar timeline-social-story-scroll">
          <label className="timeline-modal-field timeline-social-story-field">
            <span className="timeline-modal-field-label timeline-social-story-field-label">{m.question}</span>
            <textarea
              className="timeline-modal-input timeline-modal-input--multiline timeline-social-story-input timeline-social-story-input--headline"
              value={customHeadline}
              onChange={(e) => onHeadlineChange(e.target.value)}
              rows={3}
            />
          </label>
          <p id="timeline-social-story-desc" className="timeline-modal-body timeline-social-story-body">
            {idea.subhead}
          </p>
          <label className="timeline-modal-field timeline-social-story-field">
            <span className="timeline-modal-field-label timeline-social-story-field-label">{m.secondSegment}</span>
            <select
              className="timeline-modal-input timeline-social-story-input"
              value={idea.companion?.id ?? ''}
              onChange={(e) => onCompanionChange(e.target.value || null)}
            >
              <option value="">{m.noSecondSegment}</option>
              {companionOptions.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.title} ({formatYearPlain(node.time_start)}–{formatYearPlain(node.time_end)})
                </option>
              ))}
            </select>
          </label>

          <div className="timeline-social-story-card" aria-label={m.cardPreviewAria}>
            <p className="timeline-social-story-card-kicker">{m.cardKicker}</p>
            <p className="timeline-social-story-card-headline">{customHeadline}</p>
            <div
              className={`timeline-social-story-card-media${idea.companion ? '' : ' timeline-social-story-card-media--single'}`}
            >
              <div className="timeline-social-story-card-portrait">
                <div className="timeline-social-story-card-portrait-frame">
                  <span className="timeline-social-story-card-time-badge">
                    {formatTimeRange(idea.primary.time_start, idea.primary.time_end)}
                  </span>
                  {displayedPrimaryImage ? <img src={displayedPrimaryImage} alt="" /> : <div className="timeline-social-story-card-placeholder" />}
                </div>
                <span>{idea.primary.title}</span>
                <div className="timeline-social-story-card-image-tools">
                  <input
                    className="timeline-social-story-image-url"
                    type="url"
                    placeholder={m.imageUrlPlaceholder}
                    value={primaryImageOverride}
                    onChange={(e) => setPrimaryImageOverride(e.target.value)}
                  />
                  <div className="timeline-social-story-card-image-actions">
                    <button
                      type="button"
                      className="timeline-nav-btn timeline-confirm-btn"
                      onClick={() => setReloadTick((v) => v + 1)}
                    >
                      {m.reload}
                    </button>
                    <button
                      type="button"
                      className="timeline-nav-btn timeline-confirm-btn"
                      onClick={() => openGoogleImageSearch(idea.primary.title)}
                    >
                      {m.googleImage}
                    </button>
                  </div>
                </div>
              </div>
              {idea.companion ? (
                <div className="timeline-social-story-card-portrait timeline-social-story-card-portrait--alt">
                  <div className="timeline-social-story-card-portrait-frame">
                    <span className="timeline-social-story-card-time-badge">
                      {formatTimeRange(idea.companion.time_start, idea.companion.time_end)}
                    </span>
                    {displayedCompanionImage ? <img src={displayedCompanionImage} alt="" /> : <div className="timeline-social-story-card-placeholder" />}
                  </div>
                  <span>{idea.companion.title}</span>
                  <div className="timeline-social-story-card-image-tools">
                    <input
                      className="timeline-social-story-image-url"
                      type="url"
                      placeholder={m.imageUrlPlaceholder}
                      value={companionImageOverride}
                      onChange={(e) => setCompanionImageOverride(e.target.value)}
                    />
                    <div className="timeline-social-story-card-image-actions">
                      <button
                        type="button"
                        className="timeline-nav-btn timeline-confirm-btn"
                        onClick={() => setReloadTick((v) => v + 1)}
                      >
                        {m.reload}
                      </button>
                      <button
                        type="button"
                        className="timeline-nav-btn timeline-confirm-btn"
                        onClick={() => openGoogleImageSearch(idea.companion!.title)}
                      >
                        {m.googleImage}
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
            {idea.companion ? (
              <div className="timeline-social-story-card-bars" aria-hidden>
                <div className="timeline-social-story-card-bar">
                  <span>{idea.primary.title}</span>
                </div>
                <div className="timeline-social-story-card-bar timeline-social-story-card-bar--alt">
                  <span>{idea.companion.title}</span>
                </div>
              </div>
            ) : null}
            <p className="timeline-modal-caption timeline-social-story-card-foot">
              {formatYearPlain(idea.viewport.timeMin)}–{formatYearPlain(idea.viewport.timeMax)} · time.typology.network
            </p>
          </div>

          <div className="timeline-social-story-pair">
            <div className="timeline-social-story-chip">
              <strong>{idea.primary.title}</strong>
              <span>
                {formatYearPlain(idea.primary.time_start)}–{formatYearPlain(idea.primary.time_end)}
              </span>
            </div>
            {idea.companion ? (
              <div className="timeline-social-story-chip">
                <strong>{idea.companion.title}</strong>
                <span>
                  {formatYearPlain(idea.companion.time_start)}–{formatYearPlain(idea.companion.time_end)}
                </span>
              </div>
            ) : (
              <div className="timeline-social-story-chip timeline-social-story-chip--single">
                <strong>{m.segmentLink}</strong>
                <span>{m.segmentLinkHint}</span>
              </div>
            )}
          </div>

          <aside className="timeline-modal-inset timeline-social-story-window">
            <span className="timeline-modal-inset-label timeline-social-story-window-label">{m.focusWindow}</span>
            <p className="timeline-modal-inset-value">
              {formatYearPlain(idea.viewport.timeMin)}–{formatYearPlain(idea.viewport.timeMax)}
            </p>
            <p className="timeline-modal-inset-note timeline-social-story-window-note">
              {idea.companion ? `${m.sharedOverlap} ${idea.overlapLabel}` : `${m.singleSpan} ${idea.overlapLabel}`}
            </p>
          </aside>
        </div>

        <footer className="timeline-modal-actions timeline-confirm-actions">
          <button type="button" className="timeline-nav-btn timeline-confirm-btn" onClick={onClose}>
            {c.close}
          </button>
          <button type="button" className="timeline-nav-btn timeline-confirm-btn" onClick={onPreview}>
            {m.previewViewport}
          </button>
          <button
            type="button"
            className="timeline-nav-btn timeline-confirm-btn"
            onClick={() =>
              onExportImage({
                primary: displayedPrimaryImage ?? null,
                companion: displayedCompanionImage ?? null,
              })
            }
          >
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
