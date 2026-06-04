import { useCallback, useEffect, useRef, useState } from 'react'

const WIKIPEDIA_DONATE_URL = 'https://donate.wikimedia.org/wiki/Special:LandingPage?uselang=en'

export interface TimelineAboutModalProps {
  open: boolean
  onClose: () => void
}

export function TimelineAboutModal({ open, onClose }: TimelineAboutModalProps) {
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
        <div className="timeline-glass-panel-header">
          <h2 id="timeline-about-title" className="timeline-nav-title">
            About time
          </h2>
          <button
            type="button"
            className="timeline-nav-dock-collapse"
            onClick={onClose}
            aria-label="Close about"
            title="Close"
          >
            ×
          </button>
        </div>
        <div className={scrollClass}>
          <div
            ref={scrollRef}
            className="timeline-about-body"
            onScroll={updateScrollFades}
          >
            <p className="timeline-about-lead">
              <strong>time</strong> is an interactive timeline for typology — a single canvas that
              moves from cosmic deep time to human lifespans without changing tools or context.
            </p>

            <section className="timeline-about-section" aria-labelledby="about-use">
              <h3 id="about-use" className="timeline-about-heading">
                How to explore
              </h3>
              <p>
                Drag to pan along the axis, scroll to zoom between scales, and use the tier sidebar
                to focus rows (eras, culture, science, economy, and more). Double-click a segment to
                expand details; use the Wikipedia link on an expanded segment when you want the full
                article.
              </p>
            </section>

            <section className="timeline-about-section" aria-labelledby="about-data">
              <h3 id="about-data" className="timeline-about-heading">
                Data &amp; sources
              </h3>
              <p>
                Events combine a curated demo catalog with a global mesh backed by{' '}
                <a href="https://www.wikidata.org" target="_blank" rel="noopener noreferrer">
                  Wikidata
                </a>
                . Summaries and media often trace to{' '}
                <a href="https://www.wikipedia.org" target="_blank" rel="noopener noreferrer">
                  Wikipedia
                </a>{' '}
                — free knowledge maintained by volunteers worldwide.
              </p>
            </section>

            <aside className="timeline-about-donate" aria-labelledby="about-wikipedia">
              <h3 id="about-wikipedia" className="timeline-about-heading">
                Support Wikipedia
              </h3>
              <p>
                If this timeline sends you down worthwhile rabbit holes, consider supporting the
                encyclopedia that makes much of it possible.
              </p>
              <p>
                <a
                  href={WIKIPEDIA_DONATE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="timeline-about-donate-link"
                >
                  Donate to the Wikimedia Foundation
                </a>
              </p>
            </aside>

            <section className="timeline-about-section" aria-labelledby="about-credits">
              <h3 id="about-credits" className="timeline-about-heading">
                Credits
              </h3>
              <p>
                Concept and direction by{' '}
                <strong>Christian Fiebig</strong> (ideator). Built for{' '}
                <a href="https://time.typology.network" target="_blank" rel="noopener noreferrer">
                  time.typology.network
                </a>
                .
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
