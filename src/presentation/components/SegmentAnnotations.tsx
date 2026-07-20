import {
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import { EMPTY_MULTI_TAP, registerMultiTap, type MultiTapState } from '../../state/doubleTap'
import { detailLabelPrefix, undatedDetailAnnotationsForParent } from '../../data/segmentDetails'
import { SegmentExpandHighlights } from './SegmentExpandHighlights'
import { DetailEventIcon } from './detailEventIcons'
import { IconCrossedSwords, IconExplosion } from './segmentConflictIcons'
import type { SegmentDetailEvent } from '../../data/segmentDetails'
import type { LodTier, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import { expandedGroupBounds } from '../../state/segmentAgeAxis'
import { segmentAccentCss } from '../../state/lod/tierColors'
import { visibleBarSpan } from '../canvas/barVisibility'
import { formatTickYear } from '../../state/timeAxis'
import { NARROW_BAR_MAX_PX, WIDE_BAR_LABEL_MAX_PX } from '../canvas/drawSegments'
import type { TimelineLayout } from '../canvas/tierLayout'
import { UNDERLAY_LABEL_HEIGHT } from '../canvas/tierLayout'
import { estimateExternalLabelSize, stackExternalLabelOffsets } from './annotationLayout'
import { buildSegmentHighlightState } from '../../state/segmentHighlight'
import {
  expandedParentChrome,
  layoutDetailClusters,
  layoutUndatedDetailCluster,
  type DetailClusterAnnotation,
  type DetailClusterItem,
} from './detailClusterLayout'
import { SegmentLabelActions } from './SegmentLabelActions'
import { buildSocialStoryIdea } from './socialStoryIdea'
import { segmentConflictKind } from '../../state/segmentConflict'
export interface SegmentAnnotationsProps {
  layout: TimelineLayout
  viewport: ViewportBounds
  scaleMode: TimeScaleMode
  plotWidth: number
  tierLabelWidth: number
  selectedNodeId?: string | null
  expandedNodeId?: string | null
  onSelectSegment?: (nodeId: string) => void
  onExpandSegment?: (nodeId: string) => void
  onExpandCollection?: (nodeId: string) => void
  onZoomToSegment?: (nodeId: string) => void
  onOpenSocialStory?: (nodeId: string) => void
  onRequestWikipediaOverview?: (nodeId: string, anchor: { left: number; top: number }) => void
  collectionSourceId?: string | null
  themeAnchorIds?: readonly string[]
  subSegmentRevealKey?: number
  expandedDetails?: SegmentDetailEvent[]
  loadingDetailsParentId?: string | null
  onRequestDetailWikipedia?: (title: string, wikidataId: string | null, fallbackQid?: string | null) => void
}

const LABEL_MULTI_TAP_MS = 520
const LABEL_MULTI_TAP_PX = 36

function formatSpan(start: number, end: number): string {
  if (Math.abs(end - start) < 0.5) return formatTickYear(start)
  return `${formatTickYear(start)} – ${formatTickYear(end)}`
}

function shortTitle(title: string, maxLen = 28): string {
  if (title.length <= maxLen) return title
  return `${title.slice(0, maxLen - 1)}…`
}

function relatedTooltipPosition(
  kind: 'pill' | 'external',
  item: PillLabelItem | ExternalLabelItem,
): { left: number; top: number } {
  if (kind === 'pill') {
    const pill = item as PillLabelItem
    return { left: pill.left, top: pill.top + pill.height + 6 }
  }
  const ext = item as ExternalLabelItem
  return { left: ext.left, top: ext.top + ext.stackDy + 30 }
}

interface LabelItemBase {
  key: string
  tier: LodTier
  short: string
  full: string
  span: string
  left: number
  top: number
  accentColor: string
  selected: boolean
  showActions: boolean
  socialStoryAvailable: boolean
  isUnderlay?: boolean
  conflictKind?: 'war' | 'catastrophe' | null
  detailKind?: string | null
  detailSubtitle?: string | null
}

interface PillLabelItem extends LabelItemBase {
  maxWidth: number
  height: number
}

interface ExternalLabelItem extends LabelItemBase {
  stackDy: number
}

function stopPlotGesture(e: PointerEvent) {
  e.stopPropagation()
}

function SegmentLabelButton({
  kind,
  item,
  textExpanded,
  segmentExpanded,
  isSubFocus = false,
  onToggleText,
  onSelectSegment,
  onExpandSegment,
  onExpandCollection,
  onZoomSegment,
  onShowInfo,
  onSocialStory,
  onTitleHoverChange,
  emphasized = false,
  detailsActive = false,
  detailsLoading = false,
  relationsActive = false,
}: {
  kind: 'pill' | 'external'
  item: PillLabelItem | ExternalLabelItem
  textExpanded: boolean
  segmentExpanded: boolean
  isSubFocus?: boolean
  onToggleText: () => void
  onSelectSegment?: () => void
  onExpandSegment?: () => void
  onExpandCollection?: () => void
  onZoomSegment?: () => void
  onShowInfo?: () => void
  onSocialStory?: () => void
  onTitleHoverChange?: (hovered: boolean) => void
  emphasized?: boolean
  detailsActive?: boolean
  detailsLoading?: boolean
  relationsActive?: boolean
}) {
  const tapRef = useRef<MultiTapState>(EMPTY_MULTI_TAP)
  const tierClass = item.tier.replace('tier_', '')
  const showExpanded = isSubFocus || textExpanded

  const handleLabelClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    const { tapCount, next } = registerMultiTap(tapRef.current, e.clientX, e.clientY, Date.now(), {
      intervalMs: LABEL_MULTI_TAP_MS,
      slopPx: LABEL_MULTI_TAP_PX,
    })
    tapRef.current = next

    if (tapCount >= 3) {
      tapRef.current = EMPTY_MULTI_TAP
      onZoomSegment?.()
      return
    }
    if (tapCount === 2) {
      if (e.shiftKey) {
        onExpandCollection?.()
        return
      }
      if (segmentExpanded || isSubFocus) return
      onExpandSegment?.()
      return
    }
    if (isSubFocus) {
      onSelectSegment?.()
      return
    }
    if (segmentExpanded) return
    onToggleText()
  }
  const selected = item.selected ? ' is-selected' : ''
  const expanded = showExpanded ? ' is-label-expanded' : ''
  const saturated = emphasized ? ' is-emphasized' : ''
  const subFocusClass = isSubFocus ? ' is-sub-focus' : ''
  const underlayClass = item.isUnderlay ? ' is-underlay' : ''

  const showActions = item.showActions && !isSubFocus

  const handleTitlePointerEnter = () => onTitleHoverChange?.(true)
  const handleTitlePointerLeave = () => onTitleHoverChange?.(false)

  if (kind === 'pill') {
    const pill = item as PillLabelItem
    const chipHeight = pill.isUnderlay ? UNDERLAY_LABEL_HEIGHT : pill.height
    const conflictIcon =
      pill.conflictKind === 'war' ? (
        <IconCrossedSwords />
      ) : pill.conflictKind === 'catastrophe' ? (
        <IconExplosion />
      ) : null
    const detailIcon = pill.detailKind ? <DetailEventIcon kind={pill.detailKind} size={11} /> : null
    const displayShort = showExpanded
      ? pill.full
      : pill.detailSubtitle
        ? `${pill.short}`
        : pill.short
    return (
      <div
        className={`segment-pill-label-wrap segment-pill-label-wrap--${tierClass}${selected}${expanded}${saturated}${subFocusClass}${underlayClass}`}
        style={{
          top: pill.top,
          left: pill.left,
          height: pill.isUnderlay ? chipHeight : pill.height,
          maxWidth: pill.maxWidth,
        }}
        onPointerEnter={handleTitlePointerEnter}
        onPointerLeave={handleTitlePointerLeave}
      >
        <div className="segment-label-hover-group">
          <button
            type="button"
            className={`segment-pill-label segment-pill-label--${tierClass}${selected}${expanded}${saturated}${subFocusClass}${underlayClass}${pill.conflictKind ? ` is-conflict-${pill.conflictKind}` : ''}${pill.detailKind ? ` is-detail-kind-${pill.detailKind}` : ''}`}
            aria-expanded={showExpanded}
            aria-label={pill.full}
            title={showExpanded ? undefined : pill.full}
            onPointerDown={stopPlotGesture}
            onClick={handleLabelClick}
          >
            <span
              className="segment-label-chip"
              style={{ height: chipHeight, borderRadius: chipHeight / 2 }}
            >
              {conflictIcon ? (
                <span className="segment-label-conflict-icon" aria-hidden>
                  {conflictIcon}
                </span>
              ) : detailIcon ? (
                <span className="segment-label-detail-icon" aria-hidden>
                  {detailIcon}
                </span>
              ) : null}
              <span className="segment-label-short">{displayShort}</span>
            </span>
          </button>
          {showActions ? (
            <SegmentLabelActions
              onZoom={onZoomSegment}
              onShowInfo={onShowInfo}
              onExpandDetails={onExpandSegment}
              onExpandRelations={onExpandCollection}
              onSocialStory={onSocialStory}
              detailsActive={detailsActive}
              detailsLoading={detailsLoading}
              relationsActive={relationsActive}
            />
          ) : null}
        </div>
        <span className="segment-label-detail">
          {pill.detailSubtitle ? `${pill.span} · ${pill.detailSubtitle}` : pill.span}
        </span>
      </div>
    )
  }

  const ext = item as ExternalLabelItem
  return (
    <div
      className={`segment-external-label-wrap segment-external-label-wrap--${tierClass}${selected}${expanded}${saturated}${subFocusClass}`}
      style={{
        top: ext.top + ext.stackDy,
        left: ext.left,
      }}
      onPointerEnter={handleTitlePointerEnter}
      onPointerLeave={handleTitlePointerLeave}
    >
      <div
        className="segment-label-hover-group segment-label-hover-group--external"
        style={{ borderLeftColor: ext.accentColor }}
      >
        <button
          type="button"
          className={`segment-annotation-external segment-annotation-external--${tierClass}${selected}${expanded}${saturated}${subFocusClass}${ext.conflictKind ? ` is-conflict-${ext.conflictKind}` : ''}`}
          aria-expanded={showExpanded}
          aria-label={ext.full}
          title={showExpanded ? undefined : ext.full}
          onPointerDown={stopPlotGesture}
          onClick={handleLabelClick}
        >
          {ext.conflictKind === 'war' ? (
            <span className="segment-label-conflict-icon" aria-hidden>
              <IconCrossedSwords />
            </span>
          ) : ext.conflictKind === 'catastrophe' ? (
            <span className="segment-label-conflict-icon" aria-hidden>
              <IconExplosion />
            </span>
          ) : ext.detailKind ? (
            <span className="segment-label-detail-icon" aria-hidden>
              <DetailEventIcon kind={ext.detailKind} size={11} />
            </span>
          ) : null}
          <span className="segment-label-short">{showExpanded ? ext.full : ext.short}</span>
          <span className="segment-label-detail segment-label-detail--stacked">
            {ext.detailSubtitle ? `${ext.span} · ${ext.detailSubtitle}` : ext.span}
          </span>
        </button>
        {showActions ? (
          <SegmentLabelActions
            onZoom={onZoomSegment}
            onShowInfo={onShowInfo}
            onExpandDetails={onExpandSegment}
            onExpandRelations={onExpandCollection}
            onSocialStory={onSocialStory}
            detailsActive={detailsActive}
            detailsLoading={detailsLoading}
            relationsActive={relationsActive}
          />
        ) : null}
      </div>
    </div>
  )
}

function DetailClusterCard({
  cluster,
  clipLeft,
  clipTop,
  parentQid,
  selectedNodeId = null,
  onDismiss,
  onSelectDetail,
  onRequestDetailWikipedia,
  mode = 'anchored',
}: {
  cluster: DetailClusterAnnotation
  clipLeft?: number
  clipTop?: number
  parentQid: string | null
  selectedNodeId?: string | null
  onDismiss?: () => void
  onSelectDetail?: (nodeId: string) => void
  onRequestDetailWikipedia?: (
    title: string,
    wikidataId: string | null,
    fallbackQid?: string | null,
  ) => void
  mode?: 'anchored' | 'tooltip'
}) {
  const handleItemDoubleClick = (item: DetailClusterItem) => {
    onRequestDetailWikipedia?.(item.title, item.wikidataId, parentQid)
  }

  const card = (
    <div
      className={`segment-detail-cluster segment-detail-cluster--compact${mode === 'tooltip' ? ' segment-detail-cluster--tooltip' : ''}`}
      style={{
        marginTop: mode === 'tooltip' ? 0 : undefined,
        maxWidth: cluster.maxWidth,
        minHeight: cluster.maxHeight,
      }}
    >
      <div className="segment-detail-cluster-row">
        <span className="segment-detail-cluster-time">{cluster.timeLabel}</span>
        <div className="segment-detail-cluster-items" role="list">
          {cluster.items.map((item, index) => (
            <span key={item.id} className="segment-detail-cluster-item-wrap" role="listitem">
              {index > 0 ? <span className="segment-detail-cluster-sep" aria-hidden>·</span> : null}
              <button
                type="button"
                className={`segment-detail-cluster-item${selectedNodeId === item.nodeId ? ' is-selected' : ''}`}
                title={`${item.title} — double-click for Wikipedia`}
                onPointerDown={stopPlotGesture}
                onClick={(e) => {
                  e.stopPropagation()
                  onSelectDetail?.(item.nodeId)
                }}
                onDoubleClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  handleItemDoubleClick(item)
                }}
              >
                <span className="segment-detail-cluster-icon" aria-hidden>
                  <DetailEventIcon kind={item.kind} size={10} />
                </span>
                {item.title}
              </button>
            </span>
          ))}
          {cluster.overflow > 0 ? (
            <span className="segment-detail-cluster-more">+{cluster.overflow}</span>
          ) : null}
        </div>
        {onDismiss ? (
          <button
            type="button"
            className="segment-annotation-dismiss segment-annotation-dismiss--compact"
            aria-label="Hide annotation"
            title="Hide annotation"
            onPointerDown={stopPlotGesture}
            onClick={(e) => {
              e.stopPropagation()
              onDismiss()
            }}
          >
            −
          </button>
        ) : null}
      </div>
    </div>
  )

  if (mode === 'tooltip') return card

  const wrapTop = Math.min(cluster.top, cluster.anchorY) - 2
  const wrapHeight = cluster.top + cluster.maxHeight - wrapTop + 4
  const relLeft = cluster.left - (clipLeft ?? 0)
  const relTop = wrapTop - (clipTop ?? 0)
  const cardOffsetY = cluster.top - wrapTop
  const anchorX = cluster.anchorX - cluster.left
  const anchorY = cluster.anchorY - wrapTop
  const attachX = cluster.maxWidth / 2
  const attachY =
    cluster.placement === 'below' ? cardOffsetY : cardOffsetY + cluster.maxHeight
  const midY = anchorY + (attachY - anchorY) * 0.5
  const connectorPath = `M ${anchorX} ${anchorY} C ${anchorX} ${midY}, ${attachX} ${midY}, ${attachX} ${attachY}`

  return (
    <div
      className="segment-detail-cluster-wrap"
      style={{
        left: relLeft,
        top: relTop,
        width: cluster.maxWidth,
        height: wrapHeight,
      }}
      onPointerDown={stopPlotGesture}
    >
      <svg
        className="segment-detail-connector"
        aria-hidden
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: cluster.maxWidth,
          height: wrapHeight,
          overflow: 'visible',
          pointerEvents: 'none',
        }}
      >
        <path d={connectorPath} fill="none" strokeWidth="1.25" />
      </svg>
      <div
        style={{
          marginTop: cardOffsetY,
          maxWidth: cluster.maxWidth,
          minHeight: cluster.maxHeight,
        }}
      >
        {card}
      </div>
    </div>
  )
}

export function SegmentAnnotations({
  layout,
  viewport,
  scaleMode,
  plotWidth,
  tierLabelWidth,
  selectedNodeId = null,
  expandedNodeId = null,
  activeThemeId = null,
  onSelectSegment,
  onExpandSegment,
  onExpandCollection,
  onZoomToSegment,
  onOpenSocialStory,
  onRequestWikipediaOverview,
  collectionSourceId = null,
  themeAnchorIds = [],
  subSegmentRevealKey = 0,
  expandedDetails = [],
  loadingDetailsParentId = null,
  onRequestDetailWikipedia,
}: SegmentAnnotationsProps & { activeThemeId?: string | null }) {
  const [expandedLabelKey, setExpandedLabelKey] = useState<string | null>(null)
  const [dismissedClusterKeys, setDismissedClusterKeys] = useState<Set<string>>(() => new Set())
  const [dismissedSubAnnotationIds, setDismissedSubAnnotationIds] = useState<Set<string>>(
    () => new Set(),
  )
  const [parentTitleHover, setParentTitleHover] = useState(false)
  const [relatedTooltipHover, setRelatedTooltipHover] = useState(false)
  const [highlightsHovered, setHighlightsHovered] = useState(false)
  const highlightHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const setHighlightsHover = (hovered: boolean) => {
    if (highlightHideTimerRef.current) {
      clearTimeout(highlightHideTimerRef.current)
      highlightHideTimerRef.current = null
    }
    if (hovered) {
      setHighlightsHovered(true)
      return
    }
    // Brief delay so the pointer can move from a highlight chip onto a cluster card.
    highlightHideTimerRef.current = setTimeout(() => {
      highlightHideTimerRef.current = null
      setHighlightsHovered(false)
    }, 180)
  }

  const resetDeps = `${viewport.timeMin}:${viewport.timeMax}:${plotWidth}`
  const [prevResetDeps, setPrevResetDeps] = useState(resetDeps)
  if (resetDeps !== prevResetDeps) {
    setPrevResetDeps(resetDeps)
    setExpandedLabelKey(null)
  }

  const [prevExpandedNodeId, setPrevExpandedNodeId] = useState(expandedNodeId)
  if (expandedNodeId !== prevExpandedNodeId) {
    setPrevExpandedNodeId(expandedNodeId)
    if (!expandedNodeId) {
      setExpandedLabelKey(null)
      setDismissedClusterKeys(new Set())
      setDismissedSubAnnotationIds(new Set())
      setParentTitleHover(false)
      setRelatedTooltipHover(false)
      setHighlightsHovered(false)
    }
  }

  const subFocusDeps = `${selectedNodeId}:${subSegmentRevealKey}`
  const [prevSubFocusDeps, setPrevSubFocusDeps] = useState(subFocusDeps)
  if (subFocusDeps !== prevSubFocusDeps) {
    setPrevSubFocusDeps(subFocusDeps)
    if (selectedNodeId && subSegmentRevealKey !== 0) {
      setDismissedSubAnnotationIds((prev) => {
        if (!prev.has(selectedNodeId)) return prev
        const next = new Set(prev)
        next.delete(selectedNodeId)
        return next
      })
    }
  }

  const toggleLabelText = (key: string) => {
    setExpandedLabelKey((prev) => {
      const next = prev === key ? null : key
      if (next) onSelectSegment?.(key)
      return next
    })
  }
  const highlightState = useMemo(
    () =>
      buildSegmentHighlightState(
        layout.rows.map((r) => r.node),
        {
          selectedNodeId,
          expandedNodeId,
          activeThemeId: activeThemeId ?? null,
          collectionSourceId: collectionSourceId ?? null,
          themeAnchorIds,
        },
      ),
    [layout.rows, selectedNodeId, expandedNodeId, activeThemeId, collectionSourceId, themeAnchorIds],
  )

  const detailClusters = useMemo(
    () =>
      layoutDetailClusters(
        layout,
        expandedNodeId,
        viewport,
        plotWidth,
        scaleMode,
        tierLabelWidth,
      ),
    [layout, expandedNodeId, viewport, plotWidth, scaleMode, tierLabelWidth],
  )

  const undatedDetailCluster = useMemo(() => {
    if (!expandedNodeId || expandedDetails.length === 0) return null
    const parent = layout.rows.find((r) => r.node.id === expandedNodeId)?.node
    if (!parent) return null
    const undated = undatedDetailAnnotationsForParent(parent, expandedDetails)
    return layoutUndatedDetailCluster(
      layout,
      expandedNodeId,
      undated,
      viewport,
      plotWidth,
      scaleMode,
      tierLabelWidth,
    )
  }, [layout, expandedNodeId, expandedDetails, viewport, plotWidth, scaleMode, tierLabelWidth])

  const expandedParentQid = useMemo(() => {
    if (!expandedNodeId) return null
    const parent = layout.rows.find((r) => r.node.id === expandedNodeId)?.node
    return parent?.wikidata_id ?? null
  }, [layout.rows, expandedNodeId])

  const groupBounds = useMemo(
    () =>
      expandedNodeId
        ? expandedGroupBounds(layout.rows, expandedNodeId, viewport, plotWidth, scaleMode)
        : null,
    [layout.rows, expandedNodeId, viewport, plotWidth, scaleMode],
  )

  const expandedClip = useMemo(() => {
    if (!groupBounds) return null
    const clipLeft = Math.max(groupBounds.x0, tierLabelWidth)
    const clipTop = groupBounds.yTop
    return {
      clipLeft,
      clipTop,
      width: Math.max(groupBounds.x1 - clipLeft, 0),
      height: groupBounds.yBottom - clipTop,
    }
  }, [groupBounds, tierLabelWidth])

  const selectedDetailParentId = useMemo(() => {
    if (!selectedNodeId || !expandedNodeId) return null
    const row = layout.rows.find((r) => r.node.id === selectedNodeId)
    if (!row?.isDetail) return null
    const parentId = row.node.metadata?.parentId
    return typeof parentId === 'string' && parentId === expandedNodeId ? parentId : null
  }, [layout.rows, selectedNodeId, expandedNodeId])

  const { pillLabels, externalLabels, subFocusLabels } = useMemo(() => {
    if (plotWidth <= 0) return { pillLabels: [], externalLabels: [], subFocusLabels: [] }

    const pill: PillLabelItem[] = []
    const external: Omit<ExternalLabelItem, 'stackDy'>[] = []
    const subFocus: { kind: 'pill' | 'external'; item: PillLabelItem | ExternalLabelItem }[] = []
    const externalStackInputs: { key: string; left: number; top: number }[] = []
    const storyNodes = layout.rows.map((row) => row.node)

    const pushLabel = (
      row: (typeof layout.rows)[number],
      geom: ReturnType<typeof visibleBarSpan>,
      target: 'main' | 'subFocus',
    ) => {
      if (!geom) return
      const { x0, barW, visLeft, visRight, barRight } = geom
      const isUnderlay = row.isUnderlay === true
      const labelBarW = Math.max(barW, isUnderlay ? UNDERLAY_LABEL_HEIGHT : row.barHeight)
      const category = String(row.node.metadata?.category ?? row.node.entity_type)
      const accentColor = segmentAccentCss(row.tier, category)
      const span = formatSpan(row.node.time_start, row.node.time_end)
      const full = `${detailLabelPrefix(row.node)}${row.node.title}`
      const short = shortTitle(full, 28)
      const selected = row.node.id === selectedNodeId
      const showActions = row.node.metadata?.isCollectionExpand !== true
      const socialStoryAvailable =
        showActions &&
        onOpenSocialStory != null &&
        buildSocialStoryIdea(row.node, storyNodes) !== null
      const conflictKind = segmentConflictKind(row.node)
      const detailKind =
        typeof row.node.metadata?.detailKind === 'string' ? row.node.metadata.detailKind : null
      const detailSubtitle =
        typeof row.node.metadata?.detailSubtitle === 'string'
          ? row.node.metadata.detailSubtitle
          : null

      if (!isUnderlay && labelBarW < NARROW_BAR_MAX_PX) {
        const extTop = row.y + row.barHeight / 2
        const labelLeft = Math.min(
          Math.max(barRight + 10, visRight + 4),
          plotWidth - 24,
        )
        const extItem: ExternalLabelItem = {
          key: row.node.id,
          tier: row.tier,
          short,
          full,
          span,
          left: labelLeft,
          top: extTop,
          stackDy: 0,
          accentColor,
          selected,
          showActions,
          socialStoryAvailable,
          conflictKind,
          detailKind,
          detailSubtitle,
        }
        if (target === 'subFocus') {
          subFocus.push({ kind: 'external', item: extItem })
        } else {
          external.push(extItem)
          externalStackInputs.push({
            key: row.node.id,
            left: labelLeft,
            top: extTop,
            ...estimateExternalLabelSize(short, span),
          })
        }
        return
      }

      let labelLeft =
        labelBarW > WIDE_BAR_LABEL_MAX_PX ? visLeft + 4 : Math.max(x0 + 4, visLeft + 4)
      let maxWidth = Math.min(280, Math.max(visRight - labelLeft - 8, 48))

      if (expandedNodeId === row.node.id && groupBounds && target === 'main') {
        const chrome = expandedParentChrome(
          row,
          viewport,
          plotWidth,
          scaleMode,
          tierLabelWidth,
          groupBounds,
        )
        labelLeft = chrome.labelLeft
        maxWidth = chrome.maxWidth
      }

      if (labelLeft > plotWidth - 48 || maxWidth < 24) return

      const pillItem: PillLabelItem = {
        key: row.node.id,
        tier: row.tier,
        short,
        full,
        span,
        left: labelLeft,
        top: isUnderlay ? row.y + 3 : row.y,
        maxWidth,
        height: isUnderlay ? UNDERLAY_LABEL_HEIGHT : row.barHeight,
        accentColor,
        selected,
        showActions,
        socialStoryAvailable,
        isUnderlay,
        conflictKind,
        detailKind,
        detailSubtitle,
      }
      if (target === 'subFocus') {
        subFocus.push({ kind: 'pill', item: pillItem })
      } else {
        pill.push(pillItem)
      }
    }

    for (const row of layout.rows) {
      const isDetail = row.isDetail === true

      if (isDetail && expandedNodeId) {
        if (
          selectedDetailParentId &&
          row.node.id === selectedNodeId &&
          !dismissedSubAnnotationIds.has(row.node.id)
        ) {
          const geom = visibleBarSpan(
            row.node.time_start,
            row.node.time_end,
            viewport,
            plotWidth,
            scaleMode,
            tierLabelWidth,
            4,
            row.barHeight,
          )
          pushLabel(row, geom, 'subFocus')
        }
        continue
      }
      if (isDetail) continue

      const geom = visibleBarSpan(
        row.node.time_start,
        row.node.time_end,
        viewport,
        plotWidth,
        scaleMode,
        tierLabelWidth,
        4,
        row.barHeight,
      )
      if (!geom) continue
      pushLabel(row, geom, 'main')
    }

    const stackDy = stackExternalLabelOffsets(externalStackInputs)
    return {
      pillLabels: pill,
      externalLabels: external
        .map((e) => ({ ...e, stackDy: stackDy.get(e.key) ?? 0 }))
        .sort((a, b) => a.top + a.stackDy - b.top - b.stackDy || a.left - b.left),
      subFocusLabels: subFocus,
    }
  }, [
    layout,
    viewport,
    scaleMode,
    plotWidth,
    tierLabelWidth,
    selectedNodeId,
    expandedNodeId,
    loadingDetailsParentId,
    selectedDetailParentId,
    dismissedSubAnnotationIds,
    groupBounds,
    onOpenSocialStory,
  ])

  const visibleDetailClusters = useMemo(
    () => detailClusters.filter((c) => !dismissedClusterKeys.has(c.key)),
    [detailClusters, dismissedClusterKeys],
  )

  const visibleUndatedCluster =
    undatedDetailCluster && !dismissedClusterKeys.has(undatedDetailCluster.key)
      ? undatedDetailCluster
      : null

  const expandedParentLabel = useMemo(() => {
    if (!expandedNodeId) return null
    const pill = pillLabels.find((p) => p.key === expandedNodeId)
    if (pill) return { kind: 'pill' as const, item: pill }
    const ext = externalLabels.find((e) => e.key === expandedNodeId)
    if (ext) return { kind: 'external' as const, item: ext }
    return null
  }, [expandedNodeId, pillLabels, externalLabels])

  const showRelatedTooltip = parentTitleHover || relatedTooltipHover

  const dismissSubAnnotation = (nodeId: string) => {
    setDismissedSubAnnotationIds((prev) => new Set(prev).add(nodeId))
  }

  const selectSubSegment = (nodeId: string) => {
    setDismissedSubAnnotationIds((prev) => {
      const next = new Set(prev)
      next.delete(nodeId)
      return next
    })
    onSelectSegment?.(nodeId)
  }

  return (
    <div className="segment-annotations">
      {groupBounds && expandedNodeId && expandedDetails.length > 0 ? (
        <SegmentExpandHighlights
          events={expandedDetails}
          bounds={groupBounds}
          viewport={viewport}
          scaleMode={scaleMode}
          plotWidth={plotWidth}
          tierLabelWidth={tierLabelWidth}
          onHoverChange={setHighlightsHover}
        />
      ) : null}
      {expandedClip && highlightsHovered ? (
        <div
          className="segment-expanded-clip is-highlight-revealed"
          style={{
            top: expandedClip.clipTop,
            left: expandedClip.clipLeft,
            width: expandedClip.width,
            height: expandedClip.height,
          }}
          onPointerEnter={() => setHighlightsHover(true)}
          onPointerLeave={() => setHighlightsHover(false)}
        >
          {visibleDetailClusters.map((cluster) => (
            <DetailClusterCard
              key={cluster.key}
              cluster={cluster}
              clipLeft={expandedClip.clipLeft}
              clipTop={expandedClip.clipTop}
              parentQid={expandedParentQid}
              selectedNodeId={selectedNodeId}
              onDismiss={() =>
                setDismissedClusterKeys((prev) => new Set(prev).add(cluster.key))
              }
              onSelectDetail={selectSubSegment}
              onRequestDetailWikipedia={onRequestDetailWikipedia}
            />
          ))}
        </div>
      ) : null}
      {subFocusLabels.map(({ kind, item }) => {
        const ext = kind === 'external' ? (item as ExternalLabelItem) : null
        const pill = kind === 'pill' ? (item as PillLabelItem) : null
        const top = ext ? ext.top + ext.stackDy : pill!.top
        const left = item.left
        return (
          <div
            key={`sub-focus-${item.key}`}
            className={`segment-sub-annotation-wrap${kind === 'external' ? ' segment-sub-annotation-wrap--external' : ''}`}
            style={{ top, left }}
          >
            <button
              type="button"
              className="segment-annotation-dismiss"
              aria-label="Hide annotation"
              title="Hide annotation"
              onPointerDown={stopPlotGesture}
              onClick={(e) => {
                e.stopPropagation()
                dismissSubAnnotation(item.key)
              }}
            >
              −
            </button>
            <SegmentLabelButton
              kind={kind}
              item={item}
              textExpanded
              isSubFocus
              segmentExpanded={false}
              onToggleText={() => selectSubSegment(item.key)}
              onSelectSegment={() => selectSubSegment(item.key)}
              onZoomSegment={
                onZoomToSegment ? () => onZoomToSegment(item.key) : undefined
              }
              emphasized={highlightState.emphasizedNodeIds.has(item.key)}
            />
          </div>
        )
      })}
      {pillLabels.map((item) => (
        <SegmentLabelButton
          key={item.key}
          kind="pill"
          item={item}
          textExpanded={expandedLabelKey === item.key}
          segmentExpanded={expandedNodeId === item.key}
          onToggleText={() => toggleLabelText(item.key)}
          onSelectSegment={
            onSelectSegment ? () => onSelectSegment(item.key) : undefined
          }
          onExpandSegment={
            onExpandSegment ? () => onExpandSegment(item.key) : undefined
          }
          onExpandCollection={
            onExpandCollection ? () => onExpandCollection(item.key) : undefined
          }
          onZoomSegment={
            onZoomToSegment ? () => onZoomToSegment(item.key) : undefined
          }
          onShowInfo={
            onRequestWikipediaOverview
              ? () => onRequestWikipediaOverview(item.key, relatedTooltipPosition('pill', item))
              : undefined
          }
          onSocialStory={
            item.socialStoryAvailable && onOpenSocialStory
              ? () => onOpenSocialStory(item.key)
              : undefined
          }
          detailsActive={expandedNodeId === item.key}
          detailsLoading={loadingDetailsParentId === item.key}
          relationsActive={collectionSourceId === item.key}
          emphasized={highlightState.emphasizedNodeIds.has(item.key)}
          onTitleHoverChange={
            item.key === expandedNodeId ? setParentTitleHover : undefined
          }
        />
      ))}
      {externalLabels.map((item) => (
        <SegmentLabelButton
          key={item.key}
          kind="external"
          item={item}
          textExpanded={expandedLabelKey === item.key}
          segmentExpanded={expandedNodeId === item.key}
          onToggleText={() => toggleLabelText(item.key)}
          onSelectSegment={
            onSelectSegment ? () => onSelectSegment(item.key) : undefined
          }
          onExpandSegment={
            onExpandSegment ? () => onExpandSegment(item.key) : undefined
          }
          onExpandCollection={
            onExpandCollection ? () => onExpandCollection(item.key) : undefined
          }
          onZoomSegment={
            onZoomToSegment ? () => onZoomToSegment(item.key) : undefined
          }
          onShowInfo={
            onRequestWikipediaOverview
              ? () => onRequestWikipediaOverview(item.key, relatedTooltipPosition('external', item))
              : undefined
          }
          onSocialStory={
            item.socialStoryAvailable && onOpenSocialStory
              ? () => onOpenSocialStory(item.key)
              : undefined
          }
          detailsActive={expandedNodeId === item.key}
          detailsLoading={loadingDetailsParentId === item.key}
          relationsActive={collectionSourceId === item.key}
          emphasized={highlightState.emphasizedNodeIds.has(item.key)}
          onTitleHoverChange={
            item.key === expandedNodeId ? setParentTitleHover : undefined
          }
        />
      ))}
      {visibleUndatedCluster && expandedParentLabel ? (
        <div
          className={`segment-related-tooltip${showRelatedTooltip ? ' is-visible' : ''}`}
          style={{
            ...relatedTooltipPosition(expandedParentLabel.kind, expandedParentLabel.item),
            maxWidth: visibleUndatedCluster.maxWidth,
          }}
          onPointerEnter={() => setRelatedTooltipHover(true)}
          onPointerLeave={() => setRelatedTooltipHover(false)}
          onPointerDown={stopPlotGesture}
        >
          <DetailClusterCard
            cluster={visibleUndatedCluster}
            parentQid={expandedParentQid}
            selectedNodeId={selectedNodeId}
            onSelectDetail={selectSubSegment}
            onRequestDetailWikipedia={onRequestDetailWikipedia}
            mode="tooltip"
          />
        </div>
      ) : null}
    </div>
  )
}
