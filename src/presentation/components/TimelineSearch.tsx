import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { TimelineNode } from '../../data/types/timeline'
import { searchTimelineNodes } from '../../data/searchTimeline'
import { LOD_LABELS } from '../../state/lod/tiers'
import { formatTickYear } from '../../state/timeAxis'
import { searchWikidata } from '../../data/searchWikidata'

export interface TimelineSearchProps {
  variant?: 'header' | 'dock'
  nodes: TimelineNode[]
  onJumpToNode: (node: TimelineNode) => void
  onAddTemporaryNode?: (node: TimelineNode) => void
}

function formatSpan(start: number, end: number): string {
  if (Math.abs(end - start) < 0.5) return formatTickYear(start)
  return `${formatTickYear(start)} – ${formatTickYear(end)}`
}

export function TimelineSearch({
  variant = 'header',
  nodes,
  onJumpToNode,
  onAddTemporaryNode,
}: TimelineSearchProps) {
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const fieldRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [listStyle, setListStyle] = useState<React.CSSProperties>({})

  const results = useMemo(() => searchTimelineNodes(query, nodes, 14), [query, nodes])

  const [wikidataResults, setWikidataResults] = useState<TimelineNode[]>([])
  const [loadingWikidata, setLoadingWikidata] = useState(false)

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setWikidataResults([])
      setLoadingWikidata(false)
      return
    }

    setLoadingWikidata(true)
    const t = setTimeout(async () => {
      try {
        const res = await searchWikidata(trimmed)
        const localIds = new Set(results.map((r) => r.wikidata_id ?? r.id))
        const filtered = res.filter((n) => !localIds.has(n.wikidata_id ?? n.id))
        setWikidataResults(filtered)
      } catch {
        setWikidataResults([])
      } finally {
        setLoadingWikidata(false)
      }
    }, 400)

    return () => clearTimeout(t)
  }, [query, results])

  const allResults = useMemo(() => [...results, ...wikidataResults], [results, wikidataResults])

  const resetKey = `${query}:${allResults.length}`
  const [activeIndex, setActiveIndex] = useState(0)
  const [prevResetKey, setPrevResetKey] = useState(resetKey)
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey)
    setActiveIndex(0)
  }

  const pick = (node: TimelineNode) => {
    if (node.metadata?.wikidataSearch === true) {
      onAddTemporaryNode?.(node)
    }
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
    if (!allResults.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => (i + 1) % allResults.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => (i - 1 + allResults.length) % allResults.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      pick(allResults[activeIndex])
    }
  }

  const showList = open && query.trim().length >= 2

  useLayoutEffect(() => {
    if (!showList || variant !== 'dock') {
      setListStyle({})
      return
    }
    const anchor = fieldRef.current
    if (!anchor) return

    const updatePosition = () => {
      const rect = anchor.getBoundingClientRect()
      const gap = 6
      const margin = 12
      const preferredMax = Math.min(360, Math.round(window.innerHeight * 0.45))
      const spaceBelow = window.innerHeight - rect.bottom - margin
      const spaceAbove = rect.top - margin
      const openUp = spaceBelow < 160 && spaceAbove > spaceBelow

      if (openUp) {
        const maxHeight = Math.max(96, Math.min(preferredMax, spaceAbove - gap))
        setListStyle({
          position: 'fixed',
          left: rect.left,
          width: rect.width,
          bottom: window.innerHeight - rect.top + gap,
          maxHeight,
        })
        return
      }

      const maxHeight = Math.max(96, Math.min(preferredMax, spaceBelow - gap))
      setListStyle({
        position: 'fixed',
        top: rect.bottom + gap,
        left: rect.left,
        width: rect.width,
        maxHeight,
      })
    }

    updatePosition()
    const ro = new ResizeObserver(updatePosition)
    ro.observe(anchor)
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [showList, variant, query, allResults.length, loadingWikidata])

  const resultsList = showList ? (
    <ul
      id={`${listId}-listbox`}
      className={`timeline-search-results${variant === 'dock' ? ' timeline-search-results--floating' : ''}`}
      style={variant === 'dock' ? listStyle : undefined}
      role="listbox"
    >
      {results.length > 0 && wikidataResults.length > 0 && (
        <li className="timeline-search-section-header" role="presentation">
          Local results
        </li>
      )}
      {allResults.length === 0 && !loadingWikidata ? (
        <li className="timeline-search-empty" role="option">
          No matching events
        </li>
      ) : (
        allResults.map((node, index) => {
          const isFirstWikidata = index === results.length
          return (
            <React.Fragment key={node.id}>
              {isFirstWikidata && (
                <li className="timeline-search-section-header" role="presentation">
                  Wikidata results
                </li>
              )}
              <li role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={index === activeIndex}
                  className={`timeline-search-option${index === activeIndex ? ' is-active' : ''}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(node)}
                  onMouseEnter={() => setActiveIndex(index)}
                >
                  <span className="timeline-search-option-title">
                    {node.title}
                    {!!node.metadata?.wikidataSearch && (
                      <span style={{ fontSize: '9px', opacity: 0.5, marginLeft: '6px' }}>[Wikidata]</span>
                    )}
                  </span>
                  <span className="timeline-search-option-meta">
                    {formatSpan(node.time_start, node.time_end)} · {LOD_LABELS[node.lod_tier]}
                  </span>
                </button>
              </li>
            </React.Fragment>
          )
        })
      )}
      {loadingWikidata && (
        <li className="timeline-search-loading" role="presentation">
          Searching Wikidata...
        </li>
      )}
    </ul>
  ) : null

  return (
    <div className={`timeline-search timeline-search--${variant}`}>
      <label className="timeline-search-label" htmlFor={`${listId}-input`}>
        Search timeline
      </label>
      <div ref={fieldRef} className="timeline-search-field">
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
      {variant === 'dock' && resultsList ? createPortal(resultsList, document.body) : resultsList}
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
