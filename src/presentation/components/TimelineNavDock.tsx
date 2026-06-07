import { useCallback, useRef, useState } from 'react'
import type { PersonalSegment } from '../../data/types/personalSegment'
import type { TimeWindow } from '../../data/types/timeWindow'
import type { TimelineNode, ZoomState } from '../../data/types/timeline'
import { NavIconButton } from './NavIconButton'
import { IconEye, IconTimeframe } from './navIcons'
import { TimelineDockMeta } from './TimelineDockMeta'
import { TimelineNavBar, type TimelineNavBarProps } from './TimelineNavBar'
import { TimelineSearch } from './TimelineSearch'
import { ThemeTagCloud } from './ThemeTagCloud'
import type { useAuth } from '../../state/hooks/useAuth'
import { SegmentSuggestPanel } from './SegmentSuggestPanel'
import { PersonalNodeForm } from './PersonalNodeForm'
import type { CollectionExpansionSummary, CollectionGroupMode } from '../../data/types/collectionGroup'
import { EditorReviewPanel } from './EditorReviewPanel'
import { LodBandAdminPanel } from './LodBandAdminPanel'
import { SegmentExpansionPanel } from './SegmentExpansionPanel'

type AuthSlice = Pick<
  ReturnType<typeof useAuth>,
  'profile' | 'isAuthenticated' | 'canReview' | 'isAdmin'
>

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
  activeThemeId: string | null
  onSelectTheme: (themeId: string | null) => void
  auth: AuthSlice
  selectedNode: TimelineNode | null
  collectionSourceId: string | null
  collectionSummary: CollectionExpansionSummary | null
  groupMode: CollectionGroupMode
  loadingDetails: boolean
  loadingCollection: boolean
  detailExpanded: boolean
  onExpandDetails: () => void
  onExpandCollection: () => void
  onClearCollection: () => void
  onGroupModeChange: (mode: CollectionGroupMode) => void
  onLodBandsChanged: () => void
  onMeshRefresh: () => void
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
  activeThemeId,
  onSelectTheme,
  auth,
  selectedNode,
  collectionSourceId,
  collectionSummary,
  groupMode,
  loadingDetails,
  loadingCollection,
  detailExpanded,
  onExpandDetails,
  onExpandCollection,
  onClearCollection,
  onGroupModeChange,
  onLodBandsChanged,
  onMeshRefresh,
  ...navProps
}: TimelineNavDockProps) {
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [searchOpen, setSearchOpen] = useState(false)
  const [rangesPanelOpen, setRangesPanelOpen] = useState(false)
  const [accountPanelOpen, setAccountPanelOpen] = useState(false)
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
              <ThemeTagCloud activeThemeId={activeThemeId} onSelectTheme={onSelectTheme} />
              <TimelineSearch variant="dock" nodes={nodes} onJumpToNode={onJumpToNode} />
            </div>
          ) : null}
          {auth.isAuthenticated && auth.profile ? (
            <div className="timeline-nav-account-strip">
              <button
                type="button"
                className={`timeline-nav-account-toggle${accountPanelOpen ? ' is-open' : ''}`}
                aria-expanded={accountPanelOpen}
                onClick={() => setAccountPanelOpen((o) => !o)}
              >
                {auth.profile.displayName ?? auth.profile.email} · {auth.profile.role}
              </button>
              {accountPanelOpen ? (
                <div className="timeline-nav-account-panel">
                  <SegmentExpansionPanel
                    node={selectedNode}
                    detailExpanded={detailExpanded}
                    collectionSourceId={collectionSourceId}
                    collectionSummary={collectionSummary}
                    groupMode={groupMode}
                    loadingDetails={loadingDetails}
                    loadingCollection={loadingCollection}
                    onExpandDetails={onExpandDetails}
                    onExpandCollection={onExpandCollection}
                    onClearCollection={onClearCollection}
                    onGroupModeChange={onGroupModeChange}
                  />
                  <PersonalNodeForm ownerId={auth.profile.id} onCreated={onMeshRefresh} />
                  {auth.profile.role === 'viewer' ? (
                    <SegmentSuggestPanel profile={auth.profile} selectedNode={selectedNode} />
                  ) : null}
                  {auth.canReview ? <EditorReviewPanel /> : null}
                  {auth.isAdmin ? (
                    <LodBandAdminPanel onChanged={onLodBandsChanged} />
                  ) : null}
                </div>
              ) : null}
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
