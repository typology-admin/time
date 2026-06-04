import { useMemo } from 'react'
import { detailLabelPrefix } from '../../data/segmentDetails'
import type { LodTier, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import { expandedGroupBounds } from '../../state/segmentAgeAxis'
import { segmentAccentCss } from '../../state/lod/tierColors'
import { formatTickYear, yearToX } from '../../state/timeAxis'
import { NARROW_BAR_MAX_PX, WIDE_BAR_LABEL_MAX_PX } from '../canvas/drawSegments'
import type { TimelineLayout } from '../canvas/tierLayout'
import { stackExternalLabelOffsets } from './annotationLayout'
import {
  expandedParentChrome,
  layoutDetailClusters,
  type DetailClusterAnnotation,
} from './detailClusterLayout'
import { SegmentWikipediaLink } from './SegmentWikipediaLink'

export interface SegmentAnnotationsProps {
  layout: TimelineLayout
  viewport: ViewportBounds
  scaleMode: TimeScaleMode
  plotWidth: number
  tierLabelWidth: number
  selectedNodeId?: string | null
  expandedNodeId?: string | null
  wikipediaOfferParentId?: string | null
  wikipediaUrl?: string | null
  onDismissWikipediaOffer?: () => void
}

function formatSpan(start: number, end: number): string {
  if (Math.abs(end - start) < 0.5) return formatTickYear(start)
  return `${formatTickYear(start)} – ${formatTickYear(end)}`
}

function shortTitle(title: string, maxLen = 28): string {
  if (title.length <= maxLen) return title
  return `${title.slice(0, maxLen - 1)}…`
}

interface PillLabelItem {
  key: string
  tier: LodTier
  short: string
  span: string
  left: number
  top: number
  maxWidth: number
  height: number
  accentColor: string
  selected: boolean
}

interface ExternalLabelItem {
  key: string
  tier: LodTier
  short: string
  span: string
  left: number
  top: number
  stackDy: number
  accentColor: string
  selected: boolean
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
  wikipediaOfferParentId = null,
  wikipediaUrl = null,
  onDismissWikipediaOffer,
}: SegmentAnnotationsProps) {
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

  const parentWikipediaAnchor = useMemo(() => {
    if (!expandedNodeId || wikipediaOfferParentId !== expandedNodeId || !groupBounds) {
      return null
    }
    const parentRow = layout.rows.find((r) => r.node.id === expandedNodeId && !r.isDetail)
    if (!parentRow) return null
    const chrome = expandedParentChrome(
      parentRow,
      viewport,
      plotWidth,
      scaleMode,
      tierLabelWidth,
      groupBounds,
    )
    return {
      title: parentRow.node.title,
      left: chrome.labelLeft,
      top: chrome.top + chrome.height + 4,
    }
  }, [
    expandedNodeId,
    wikipediaOfferParentId,
    groupBounds,
    layout.rows,
    viewport,
    plotWidth,
    scaleMode,
    tierLabelWidth,
  ])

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
    const seenLabelKeys = new Set<string>()

    for (const row of layout.rows) {
      const isDetail = row.isDetail === true
      if (isDetail && expandedNodeId) continue

      const x0 = yearToX(row.node.time_start, viewport, plotWidth, scaleMode)
      const x1 = yearToX(row.node.time_end, viewport, plotWidth, scaleMode)
      const barW = Math.max(x1 - x0, row.barHeight)
      const category = String(row.node.metadata?.category ?? row.node.entity_type)
      const accentColor = segmentAccentCss(row.tier, category)
      const span = formatSpan(row.node.time_start, row.node.time_end)
      const short = shortTitle(`${detailLabelPrefix(row.node)}${row.node.title}`, 28)
      const selected = row.node.id === selectedNodeId
      const dedupeKey = `${row.tier}|${short}|${Math.round(row.y / 6)}`
      if (seenLabelKeys.has(dedupeKey)) continue
      seenLabelKeys.add(dedupeKey)

      const barRight = x0 + barW
      const visLeft = Math.max(x0, tierLabelWidth)
      const visRight = Math.min(barRight, plotWidth - 8)
      if (visRight - visLeft < 10) continue

      if (barW < NARROW_BAR_MAX_PX) {
        if (barRight < tierLabelWidth || barRight > plotWidth - 8) continue
        const extTop = row.y + row.barHeight / 2
        external.push({
          key: row.node.id,
          tier: row.tier,
          short,
          span,
          left: barRight + 10,
          top: extTop,
          accentColor,
          selected,
        })
        externalStackInputs.push({ key: row.node.id, left: barRight + 10, top: extTop })
      } else {
        let labelLeft =
          barW > WIDE_BAR_LABEL_MAX_PX ? visLeft + 4 : Math.max(x0 + 4, visLeft + 4)
        let maxWidth = Math.min(280, plotWidth - labelLeft - 48)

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

        if (labelLeft > plotWidth - 48) continue

        pill.push({
          key: row.node.id,
          tier: row.tier,
          short,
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
        <div
          key={item.key}
          className={`segment-pill-label segment-pill-label--${item.tier.replace('tier_', '')}${item.selected ? ' is-selected' : ''}`}
          style={{
            top: item.top,
            left: item.left,
            height: item.height,
            maxWidth: item.maxWidth,
          }}
        >
          <span className="segment-label-chip">
            <span className="segment-label-short">{item.short}</span>
          </span>
          <span className="segment-label-detail">{item.span}</span>
        </div>
      ))}
      {parentWikipediaAnchor && wikipediaOfferParentId && onDismissWikipediaOffer ? (
        wikipediaUrl ? (
          <SegmentWikipediaLink
            title={parentWikipediaAnchor.title}
            url={wikipediaUrl}
            left={parentWikipediaAnchor.left}
            top={parentWikipediaAnchor.top}
            onDismiss={onDismissWikipediaOffer}
          />
        ) : (
          <div
            className="segment-wikipedia-offer segment-wikipedia-offer--loading"
            style={{ left: parentWikipediaAnchor.left, top: parentWikipediaAnchor.top }}
          >
            <span className="segment-wikipedia-loading">Loading Wikipedia…</span>
            <button
              type="button"
              className="segment-wikipedia-dismiss"
              onClick={onDismissWikipediaOffer}
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        )
      ) : null}
      {externalLabels.map((item) => (
        <div
          key={item.key}
          className={`segment-annotation-external segment-annotation-external--${item.tier.replace('tier_', '')}${item.selected ? ' is-selected' : ''}`}
          style={{
            top: item.top + item.stackDy,
            left: item.left,
            borderLeftColor: item.accentColor,
          }}
        >
          <span className="segment-label-short">{item.short}</span>
          <span className="segment-label-detail segment-label-detail--stacked">{item.span}</span>
        </div>
      ))}
    </div>
  )
}
