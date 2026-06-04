import { useMemo } from 'react'
import { detailLabelPrefix } from '../../data/segmentDetails'
import type { LodTier, ViewportBounds, TimeScaleMode } from '../../data/types/timeline'
import { segmentAccentCss } from '../../state/lod/tierColors'
import { formatTickYear, yearToX } from '../../state/timeAxis'
import { NARROW_BAR_MAX_PX, WIDE_BAR_LABEL_MAX_PX } from '../canvas/drawSegments'
import type { TimelineLayout } from '../canvas/tierLayout'

export interface SegmentAnnotationsProps {
  layout: TimelineLayout
  viewport: ViewportBounds
  scaleMode: TimeScaleMode
  plotWidth: number
  tierLabelWidth: number
  selectedNodeId?: string | null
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
  height: number
  accentColor: string
  selected: boolean
  isDetail: boolean
}

interface ExternalLabelItem {
  key: string
  tier: LodTier
  short: string
  span: string
  left: number
  top: number
  accentColor: string
  selected: boolean
  isDetail: boolean
}

export function SegmentAnnotations({
  layout,
  viewport,
  scaleMode,
  plotWidth,
  tierLabelWidth,
  selectedNodeId = null,
}: SegmentAnnotationsProps) {
  const { pillLabels, externalLabels } = useMemo(() => {
    if (plotWidth <= 0) return { pillLabels: [], externalLabels: [] }

    const pill: PillLabelItem[] = []
    const external: ExternalLabelItem[] = []
    const seenLabelKeys = new Set<string>()

    for (const row of layout.rows) {
      const x0 = yearToX(row.node.time_start, viewport, plotWidth, scaleMode)
      const x1 = yearToX(row.node.time_end, viewport, plotWidth, scaleMode)
      const barW = Math.max(x1 - x0, row.barHeight)
      const category = String(row.node.metadata?.category ?? row.node.entity_type)
      const accentColor = segmentAccentCss(row.tier, category)
      const span = formatSpan(row.node.time_start, row.node.time_end)
      const isDetail = row.isDetail === true
      const short = shortTitle(`${detailLabelPrefix(row.node)}${row.node.title}`, isDetail ? 24 : 28)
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
        external.push({
          key: row.node.id,
          tier: row.tier,
          short,
          span,
          left: barRight + 10,
          top: row.y + row.barHeight / 2,
          accentColor,
          selected,
          isDetail,
        })
      } else {
        const labelLeft =
          barW > WIDE_BAR_LABEL_MAX_PX
            ? visLeft + 4
            : Math.max(x0 + 4, visLeft + 4)
        if (labelLeft > plotWidth - 48) continue

        pill.push({
          key: row.node.id,
          tier: row.tier,
          short,
          span,
          left: labelLeft,
          top: row.y,
          height: row.barHeight,
          accentColor,
          selected,
          isDetail,
        })
      }
    }

    return { pillLabels: pill, externalLabels: external }
  }, [layout.rows, viewport, scaleMode, plotWidth, tierLabelWidth, selectedNodeId])

  return (
    <div className="segment-annotations">
      {pillLabels.map((item) => (
        <div
          key={item.key}
          className={`segment-pill-label segment-pill-label--${item.tier.replace('tier_', '')}${item.selected ? ' is-selected' : ''}${item.isDetail ? ' is-detail' : ''}`}
          style={{
            top: item.top,
            left: item.left,
            height: item.height,
          }}
        >
          <span className="segment-label-chip">
            <span className="segment-label-short">{item.short}</span>
          </span>
          <span className="segment-label-detail">{item.span}</span>
        </div>
      ))}
      {externalLabels.map((item) => (
        <div
          key={item.key}
          className={`segment-annotation-external segment-annotation-external--${item.tier.replace('tier_', '')}${item.selected ? ' is-selected' : ''}${item.isDetail ? ' is-detail' : ''}`}
          style={{
            top: item.top,
            left: item.left,
            borderLeftColor: item.accentColor,
          }}
        >
          <span className="segment-label-short">{item.short}</span>
          <span className="segment-label-detail">{item.span}</span>
        </div>
      ))}
    </div>
  )
}
