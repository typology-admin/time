import { useEffect, useMemo, useState, type PointerEvent } from 'react'
import { detailLabelPrefix } from '../../data/segmentDetails'
import type { LodTier, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import { expandedGroupBounds } from '../../state/segmentAgeAxis'
import { segmentAccentCss } from '../../state/lod/tierColors'
import { visibleBarSpan } from '../canvas/barVisibility'
import { formatTickYear } from '../../state/timeAxis'
import { NARROW_BAR_MAX_PX, WIDE_BAR_LABEL_MAX_PX } from '../canvas/drawSegments'
import type { TimelineLayout } from '../canvas/tierLayout'
import { stackExternalLabelOffsets } from './annotationLayout'
import {
  expandedParentChrome,
  layoutDetailClusters,
  type DetailClusterAnnotation,
} from './detailClusterLayout'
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
}

function formatSpan(start: number, end: number): string {
  if (Math.abs(end - start) < 0.5) return formatTickYear(start)
  return `${formatTickYear(start)} – ${formatTickYear(end)}`
}

function shortTitle(title: string, maxLen = 28): string {
  if (title.length <= maxLen) return title
  return `${title.slice(0, maxLen - 1)}…`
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
  onToggleText,
  onExpandSegment,
}: {
  kind: 'pill' | 'external'
  item: PillLabelItem | ExternalLabelItem
  textExpanded: boolean
  onToggleText: () => void
  onExpandSegment?: () => void
}) {
  const tierClass = item.tier.replace('tier_', '')
  const selected = item.selected ? ' is-selected' : ''
  const expanded = textExpanded ? ' is-label-expanded' : ''

  if (kind === 'pill') {
    const pill = item as PillLabelItem
    return (
      <button
        type="button"
        className={`segment-pill-label segment-pill-label--${tierClass}${selected}${expanded}`}
        style={{
          top: pill.top,
          left: pill.left,
          height: pill.height,
          maxWidth: pill.maxWidth,
        }}
        aria-expanded={textExpanded}
        aria-label={pill.full}
        title={textExpanded ? undefined : pill.full}
        onPointerDown={stopPlotGesture}
        onClick={(e) => {
          e.stopPropagation()
          onToggleText()
        }}
        onDoubleClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          onExpandSegment?.()
        }}
      >
        <span className="segment-label-chip">
          <span className="segment-label-short">{textExpanded ? pill.full : pill.short}</span>
        </span>
        <span className="segment-label-detail">{pill.span}</span>
      </button>
    )
  }

  const ext = item as ExternalLabelItem
  return (
    <button
      type="button"
      className={`segment-annotation-external segment-annotation-external--${tierClass}${selected}${expanded}`}
      style={{
        top: ext.top + ext.stackDy,
        left: ext.left,
        borderLeftColor: ext.accentColor,
      }}
      aria-expanded={textExpanded}
      aria-label={ext.full}
      title={textExpanded ? undefined : ext.full}
      onPointerDown={stopPlotGesture}
      onClick={(e) => {
        e.stopPropagation()
        onToggleText()
      }}
      onDoubleClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onExpandSegment?.()
      }}
    >
      <span className="segment-label-short">{textExpanded ? ext.full : ext.short}</span>
      <span className="segment-label-detail segment-label-detail--stacked">{ext.span}</span>
    </button>
  )
}

function DetailClusterCard({
  cluster,
  clipLeft,
  clipTop,
}: {
  cluster: DetailClusterAnnotation
  clipLeft: number
  clipTop: number
}) {
  return (
    <div
      className="segment-detail-cluster"
      style={{
        left: cluster.left - clipLeft,
        top: cluster.top - clipTop,
        maxWidth: cluster.maxWidth,
        maxHeight: cluster.maxHeight,
      }}
    >
      <div className="segment-detail-cluster-header">{cluster.timeLabel}</div>
      <ul className="segment-detail-cluster-list">
        {cluster.items.map((item) => (
          <li key={item.id}>
            <span className="segment-detail-cluster-item" title={item.title}>
              {item.short}
            </span>
          </li>
        ))}
        {cluster.overflow > 0 ? (
          <li className="segment-detail-cluster-more">+{cluster.overflow} more</li>
        ) : null}
      </ul>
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
  onSelectSegment,
  onExpandSegment,
}: SegmentAnnotationsProps) {
  const [expandedLabelKey, setExpandedLabelKey] = useState<string | null>(null)

  useEffect(() => {
    setExpandedLabelKey(null)
  }, [viewport.timeMin, viewport.timeMax, plotWidth])

  const toggleLabelText = (key: string) => {
    setExpandedLabelKey((prev) => {
      const next = prev === key ? null : key
      if (next) onSelectSegment?.(key)
      return next
    })
  }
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

  const { pillLabels, externalLabels } = useMemo(() => {
    if (plotWidth <= 0) return { pillLabels: [], externalLabels: [] }

    const pill: PillLabelItem[] = []
    const external: Omit<ExternalLabelItem, 'stackDy'>[] = []
    const externalStackInputs: { key: string; left: number; top: number }[] = []

    for (const row of layout.rows) {
      const isDetail = row.isDetail === true
      if (isDetail && expandedNodeId) continue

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

      const { x0, barW, visLeft, visRight, barRight } = geom
      const labelBarW = Math.max(barW, row.barHeight)
      const category = String(row.node.metadata?.category ?? row.node.entity_type)
      const accentColor = segmentAccentCss(row.tier, category)
      const span = formatSpan(row.node.time_start, row.node.time_end)
      const full = `${detailLabelPrefix(row.node)}${row.node.title}`
      const short = shortTitle(full, 28)
      const selected = row.node.id === selectedNodeId

      if (labelBarW < NARROW_BAR_MAX_PX) {
        const extTop = row.y + row.barHeight / 2
        const labelLeft = Math.min(
          Math.max(barRight + 10, visRight + 4),
          plotWidth - 24,
        )
        external.push({
          key: row.node.id,
          tier: row.tier,
          short,
          full,
          span,
          left: labelLeft,
          top: extTop,
          accentColor,
          selected,
        })
        externalStackInputs.push({ key: row.node.id, left: labelLeft, top: extTop })
      } else {
        let labelLeft =
          labelBarW > WIDE_BAR_LABEL_MAX_PX ? visLeft + 4 : Math.max(x0 + 4, visLeft + 4)
        let maxWidth = Math.min(280, Math.max(visRight - labelLeft - 8, 48))

        if (expandedNodeId === row.node.id && groupBounds) {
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

        if (labelLeft > plotWidth - 48 || maxWidth < 24) continue

        pill.push({
          key: row.node.id,
          tier: row.tier,
          short,
          full,
          span,
          left: labelLeft,
          top: row.y,
          maxWidth,
          height: row.barHeight,
          accentColor,
          selected,
        })
      }
    }

    const stackDy = stackExternalLabelOffsets(externalStackInputs)
    return {
      pillLabels: pill,
      externalLabels: external.map((e) => ({ ...e, stackDy: stackDy.get(e.key) ?? 0 })),
    }
  }, [
    layout.rows,
    viewport,
    scaleMode,
    plotWidth,
    tierLabelWidth,
    selectedNodeId,
    expandedNodeId,
    groupBounds,
  ])

  return (
    <div className="segment-annotations">
      {expandedClip ? (
        <div
          className="segment-expanded-clip"
          style={{
            top: expandedClip.clipTop,
            left: expandedClip.clipLeft,
            width: expandedClip.width,
            height: expandedClip.height,
          }}
        >
          {detailClusters.map((cluster) => (
            <DetailClusterCard
              key={cluster.key}
              cluster={cluster}
              clipLeft={expandedClip.clipLeft}
              clipTop={expandedClip.clipTop}
            />
          ))}
        </div>
      ) : null}
      {pillLabels.map((item) => (
        <SegmentLabelButton
          key={item.key}
          kind="pill"
          item={item}
          textExpanded={expandedLabelKey === item.key}
          onToggleText={() => toggleLabelText(item.key)}
          onExpandSegment={
            onExpandSegment ? () => onExpandSegment(item.key) : undefined
          }
        />
      ))}
      {externalLabels.map((item) => (
        <SegmentLabelButton
          key={item.key}
          kind="external"
          item={item}
          textExpanded={expandedLabelKey === item.key}
          onToggleText={() => toggleLabelText(item.key)}
          onExpandSegment={
            onExpandSegment ? () => onExpandSegment(item.key) : undefined
          }
        />
      ))}
    </div>
  )
}
