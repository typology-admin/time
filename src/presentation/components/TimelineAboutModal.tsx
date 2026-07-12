import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocale } from '../../state/hooks/useLocale'

const WIKIPEDIA_DONATE_URL = 'https://donate.wikimedia.org/wiki/Special:LandingPage?uselang=en'

export interface TimelineAboutModalProps {
  open: boolean
  onClose: () => void
}

export function TimelineAboutModal({ open, onClose }: TimelineAboutModalProps) {
  const { t } = useLocale()
  const m = t.modals.about
  const c = t.modals.common
  const panelRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [scrollFades, setScrollFades] = useState({
    overflow: false,
    top: false,
    bottom: false,
  })

  const updateScrollFades = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    const overflow = el.scrollHeight > el.clientHeight + 2
    setScrollFades({
      overflow,
      top: overflow && el.scrollTop > 6,
      bottom: overflow && el.scrollTop + el.clientHeight < el.scrollHeight - 6,
    })
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!open) return
    updateScrollFades()
    const el = scrollRef.current
    if (!el) return
    const ro = new ResizeObserver(updateScrollFades)
    ro.observe(el)
    window.addEventListener('resize', updateScrollFades)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', updateScrollFades)
    }
  }, [open, updateScrollFades])

  if (!open) return null

  const scrollClass = [
    'timeline-about-scroll',
    scrollFades.overflow && 'timeline-about-scroll--overflow',
    scrollFades.top && 'timeline-about-scroll--fade-top',
    scrollFades.bottom && 'timeline-about-scroll--fade-bottom',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="timeline-modal-root" role="presentation" onClick={onClose}>
      <div
        ref={panelRef}
        className={[
          'timeline-glass-panel',
          'timeline-about-panel',
          scrollFades.overflow && 'timeline-about-panel--constrained',
        ]
          .filter(Boolean)
          .join(' ')}
        role="dialog"
        aria-labelledby="timeline-about-title"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="timeline-modal-header timeline-modal-header--toolbar">
          <h2 id="timeline-about-title" className="timeline-modal-title">
            {m.title}
          </h2>
          <button
            type="button"
            className="timeline-nav-dock-collapse"
            onClick={onClose}
            aria-label={m.closeAria}
            title={c.close}
          >
            ×
          </button>
        </header>
        <div className={scrollClass}>
          <div
            ref={scrollRef}
            className="timeline-modal-scroll timeline-modal-scroll--hidden-bar timeline-about-body"
            onScroll={updateScrollFades}
          >
            <p className="timeline-about-lead">
              <strong>time</strong> {m.lead}
            </p>

            <section className="timeline-about-section" aria-labelledby="about-use">
              <h3 id="about-use" className="timeline-about-heading">
                {m.exploreHeading}
              </h3>
              <p>{m.exploreBody}</p>
            </section>

            <section className="timeline-about-section" aria-labelledby="about-data">
              <h3 id="about-data" className="timeline-about-heading">
                {m.dataHeading}
              </h3>
              <p>
                {m.dataIntro}{' '}
                <a href="https://www.wikidata.org" target="_blank" rel="noopener noreferrer">
                  Wikidata
                </a>
                {m.dataMid}{' '}
                <a href="https://www.wikipedia.org" target="_blank" rel="noopener noreferrer">
                  Wikipedia
                </a>
                {m.dataOutro}
              </p>
            </section>

            <aside className="timeline-about-donate" aria-labelledby="about-wikipedia">
              <h3 id="about-wikipedia" className="timeline-about-heading">
                {m.donateHeading}
              </h3>
              <p>{m.donateBody}</p>
              <p>
                <a
                  href={WIKIPEDIA_DONATE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="timeline-about-donate-link"
                >
                  {m.donateLink}
                </a>
              </p>
            </aside>

            <section className="timeline-about-section" aria-labelledby="about-credits">
              <h3 id="about-credits" className="timeline-about-heading">
                {m.creditsHeading}
              </h3>
              <p>
                {m.creditsIntro}{' '}
                <a href="https://time.typology.network" target="_blank" rel="noopener noreferrer">
                  time.typology.network
                </a>
                {m.creditsOutro}
              </p>
            </section>
          </div>
          <div className="timeline-about-fade timeline-about-fade--top" aria-hidden />
          <div className="timeline-about-fade timeline-about-fade--bottom" aria-hidden />
        </div>
      </div>
    </div>
  )
}
