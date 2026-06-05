import { useCallback, useRef, useState } from 'react'
import type { PersonalSegment } from '../../data/types/personalSegment'
import type { TimeWindow } from '../../data/types/timeWindow'
import type { TimelineNode, ZoomState } from '../../data/types/timeline'
import { NavIconButton } from './NavIconButton'
import { IconEye, IconTimeframe } from './navIcons'
import { TimelineDockMeta } from './TimelineDockMeta'
import { TimelineNavBar, type TimelineNavBarProps } from './TimelineNavBar'
import { TimelineSearch } from './TimelineSearch'

const STORAGE_KEY = 'time-nav-collapsed'

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export interface TimelineNavDockProps extends TimelineNavBarProps {
  nodes: TimelineNode[]
  zoom: ZoomState
  statusSuffix: string | null
  onZoomLevel: (level: number) => void
  onJumpToNode: (node: TimelineNode) => void
  timeWindow: TimeWindow | null
  onApplyTimeWindow: (window: TimeWindow) => void
  onClearTimeWindow: () => void
  personalSegment: PersonalSegment | null
  onApplyPersonalSegment: (segment: PersonalSegment) => void
  onClearPersonalSegment: () => void
  onZoomToPersonalSegment: (segment: PersonalSegment) => void
  onSharePersonalSegment: (segment: PersonalSegment) => void
  annotationsVisible: boolean
  onToggleAnnotationsVisible: () => void
}

export function TimelineNavDock({
  nodes,
  zoom,
  statusSuffix,
  onZoomLevel,
  onJumpToNode,
  timeWindow,
  onApplyTimeWindow,
  onClearTimeWindow,
  personalSegment,
  onApplyPersonalSegment,
  onClearPersonalSegment,
  onZoomToPersonalSegment,
  onSharePersonalSegment,
  annotationsVisible,
  onToggleAnnotationsVisible,
  ...navProps
}: TimelineNavDockProps) {
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [searchOpen, setSearchOpen] = useState(false)
  const [rangesPanelOpen, setRangesPanelOpen] = useState(false)
  const searchWrapRef = useRef<HTMLDivElement>(null)

  const expand = useCallback(() => {
    setCollapsed(false)
    try {
      localStorage.setItem(STORAGE_KEY, '0')
    } catch {
      /* ignore */
    }
  }, [])

  const collapse = useCallback(() => {
    setCollapsed(true)
    setSearchOpen(false)
    setRangesPanelOpen(false)
    try {
      localStorage.setItem(STORAGE_KEY, '1')
    } catch {
      /* ignore */
    }
  }, [])

  const toggleSearch = useCallback(() => {
    setSearchOpen((open) => {
      const next = !open
      if (next) setRangesPanelOpen(false)
      if (next) {
        window.setTimeout(() => {
          searchWrapRef.current?.querySelector<HTMLInputElement>('input')?.focus()
        }, 0)
      }
      return next
    })
  }, [])

  const toggleRangesPanel = useCallback(() => {
    setRangesPanelOpen((open) => {
      const next = !open
      if (next) setSearchOpen(false)
      return next
    })
  }, [])

  return (
    <div className={`timeline-nav-dock${collapsed ? ' is-collapsed' : ''}`}>
      {collapsed ? (
        <button
          type="button"
          className="timeline-nav-dock-fab"
          onClick={expand}
          aria-expanded={false}
          aria-controls="timeline-nav-panel"
          title="Show timeline navigation"
        >
          <span className="timeline-nav-dock-fab-icon" aria-hidden>
            ⏱
          </span>
          Navigate time
        </button>
      ) : (
        <div
          id="timeline-nav-panel"
          className="timeline-nav-dock-panel"
          role="region"
          aria-label="Navigate time"
        >
          <div className="timeline-nav-dock-header">
            <p className="timeline-nav-title">Navigate time</p>
            <div className="timeline-nav-dock-header-end">
              <NavIconButton
                label="Search timeline"
                active={searchOpen}
                onClick={toggleSearch}
                aria-expanded={searchOpen}
                aria-controls="timeline-nav-search"
              >
                <SearchIcon />
              </NavIconButton>
              <NavIconButton
                label="Add or edit timeframe"
                active={rangesPanelOpen}
                highlight={!!personalSegment}
                onClick={toggleRangesPanel}
                aria-expanded={rangesPanelOpen}
              >
                <IconTimeframe />
              </NavIconButton>
              <NavIconButton
                label={
                  annotationsVisible
                    ? 'Hide segment and event labels'
                    : 'Show segment and event labels'
                }
                active={annotationsVisible}
                onClick={onToggleAnnotationsVisible}
                aria-pressed={annotationsVisible}
              >
                <IconEye off={!annotationsVisible} />
              </NavIconButton>
              <NavIconButton label="Minimize navigation" onClick={collapse} aria-expanded>
                <MinimizeIcon />
              </NavIconButton>
            </div>
          </div>
          {searchOpen ? (
            <div id="timeline-nav-search" ref={searchWrapRef} className="timeline-nav-dock-search">
              <TimelineSearch variant="dock" nodes={nodes} onJumpToNode={onJumpToNode} />
            </div>
          ) : null}
          <TimelineDockMeta zoom={zoom} statusSuffix={statusSuffix} onZoomLevel={onZoomLevel} />
          <TimelineNavBar
            {...navProps}
            hideTitle
            rangesPanelOpen={rangesPanelOpen}
            personalSegment={personalSegment}
            onApplyPersonalSegment={onApplyPersonalSegment}
            onClearPersonalSegment={onClearPersonalSegment}
            onZoomToPersonalSegment={onZoomToPersonalSegment}
            onSharePersonalSegment={onSharePersonalSegment}
          />
        </div>
      )}
    </div>
  )
}

function SearchIcon() {
  return (
    <svg
      width="14"
      height="14"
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

function MinimizeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="5" y="11" width="14" height="2" rx="1" />
    </svg>
  )
}
