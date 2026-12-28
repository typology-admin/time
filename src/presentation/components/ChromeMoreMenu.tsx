import { useEffect, useRef, useState, type ReactNode } from 'react'

export interface ChromeMoreMenuProps {
  label: string
  children: ReactNode
}

export function ChromeMoreMenu({ label, children }: ChromeMoreMenuProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className={`timeline-chrome-more${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className="timeline-chrome-btn timeline-chrome-btn--icon"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="menu"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => setOpen((v) => !v)}
      >
        <span aria-hidden>···</span>
      </button>
      {open ? (
        <div
          className="timeline-chrome-more-panel"
          role="menu"
          onClick={(e) => {
            const el = e.target as HTMLElement
            if (el.closest('select, .timeline-language-select')) return
            setOpen(false)
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  )
}
