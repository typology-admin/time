import { useId, useMemo, useRef, useState } from 'react'
import type { TimelineNode } from '../../data/types/timeline'
import { searchTimelineNodes } from '../../data/searchTimeline'
import { LOD_LABELS } from '../../state/lod/tiers'
import { formatTickYear } from '../../state/timeAxis'

export interface TimelineSearchProps {
  variant?: 'header' | 'dock'
  nodes: TimelineNode[]
  onJumpToNode: (node: TimelineNode) => void
}

function formatSpan(start: number, end: number): string {
  if (Math.abs(end - start) < 0.5) return formatTickYear(start)
  return `${formatTickYear(start)} – ${formatTickYear(end)}`
}

export function TimelineSearch({ variant = 'header', nodes, onJumpToNode }: TimelineSearchProps) {
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const results = useMemo(
    () => searchTimelineNodes(query, nodes, 14),
    [query, nodes],
  )

  const resetKey = `${query}:${results.length}`
  const [activeIndex, setActiveIndex] = useState(0)
  const [prevResetKey, setPrevResetKey] = useState(resetKey)
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey)
    setActiveIndex(0)
  }

  const pick = (node: TimelineNode) => {
    onJumpToNode(node)
    setQuery(node.title)
    setOpen(false)
    inputRef.current?.blur()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setOpen(true)
      return
    }
    if (e.key === 'Escape') {
      setOpen(false)
      return
    }
    if (!results.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => (i + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => (i - 1 + results.length) % results.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      pick(results[activeIndex])
    }
  }

  const showList = open && query.trim().length >= 2

  return (
    <div className={`timeline-search timeline-search--${variant}`}>
      <label className="timeline-search-label" htmlFor={`${listId}-input`}>
        Search timeline
      </label>
      <div className="timeline-search-field">
        <SearchIcon />
        <input
          ref={inputRef}
          id={`${listId}-input`}
          type="search"
          className="timeline-search-input"
          placeholder="Mozart, Roman Empire, Big Bang…"
          value={query}
          autoComplete="off"
          role="combobox"
          aria-expanded={showList}
          aria-controls={showList ? `${listId}-listbox` : undefined}
          aria-autocomplete="list"
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            window.setTimeout(() => setOpen(false), 150)
          }}
          onKeyDown={onKeyDown}
        />
      </div>
      {showList ? (
        <ul
          id={`${listId}-listbox`}
          className="timeline-search-results"
          role="listbox"
        >
          {results.length === 0 ? (
            <li className="timeline-search-empty" role="option">
              No matching events
            </li>
          ) : (
            results.map((node, index) => (
              <li key={node.id} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={index === activeIndex}
                  className={`timeline-search-option${index === activeIndex ? ' is-active' : ''}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(node)}
                  onMouseEnter={() => setActiveIndex(index)}
                >
                  <span className="timeline-search-option-title">{node.title}</span>
                  <span className="timeline-search-option-meta">
                    {formatSpan(node.time_start, node.time_end)} · {LOD_LABELS[node.lod_tier]}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  )
}

function SearchIcon() {
  return (
    <svg
      className="timeline-search-icon"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20 16.65 16.65" />
    </svg>
  )
}
