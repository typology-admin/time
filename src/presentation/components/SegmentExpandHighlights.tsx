import { useEffect, useMemo, useState } from 'react'
import {
  isHighlightDetailKind,
  type SegmentDetailEvent,
  type SegmentDetailKind,
} from '../../data/segmentDetails'
import { formatTickYear, yearToX } from '../../state/timeAxis'
import type { TimeScaleMode, ViewportBounds } from '../../data/types/timeline'
import type { ExpandedGroupBounds } from '../../state/segmentAgeAxis'
import { DetailEventIcon, detailKindLabel } from './detailEventIcons'

export interface SegmentExpandHighlightsProps {
  events: SegmentDetailEvent[]
  bounds: ExpandedGroupBounds
  viewport: ViewportBounds
  scaleMode: TimeScaleMode
  plotWidth: number
  tierLabelWidth: number
  onSelectYear?: (year: number) => void
  /** Fired when pointer enters/leaves the highlights layer (drives cluster visibility). */
  onHoverChange?: (hovered: boolean) => void
}

interface HighlightChip {
  id: string
  year: number
  title: string
  subtitle?: string
  kind: SegmentDetailKind
}

interface HighlightColumn {
  year: number
  x: number
  items: HighlightChip[]
  overflow: HighlightChip[]
}

const CHIP_STEP = 52
const COLUMN_TOP_PAD = 14

function highlightChipFromEvent(e: SegmentDetailEvent): HighlightChip {
  return {
    id: e.id,
    year: Math.round(e.time_start),
    title: e.title,
    subtitle: e.subtitle,
    kind: e.kind,
  }
}

function layoutHighlightColumns(
  events: SegmentDetailEvent[],
  bounds: ExpandedGroupBounds,
  viewport: ViewportBounds,
  scaleMode: TimeScaleMode,
  plotWidth: number,
  tierLabelWidth: number,
): { columns: HighlightColumn[]; zoneTop: number; zoneBottom: number } {
  const innerLeft = Math.max(bounds.x0, tierLabelWidth) + 6
  const innerRight = Math.min(bounds.x1, plotWidth) - 6
  const zoneTop = bounds.yTop + bounds.parent.barHeight + 8
  const zoneBottom = bounds.detailsBottom - 8
  const zoneHeight = Math.max(zoneBottom - zoneTop, CHIP_STEP)
  const maxPerColumn = Math.max(1, Math.floor((zoneHeight - COLUMN_TOP_PAD) / CHIP_STEP))

  const byYear = new Map<number, HighlightChip[]>()
  for (const e of events) {
    if (!isHighlightDetailKind(e.kind)) continue
    const chip = highlightChipFromEvent(e)
    const list = byYear.get(chip.year) ?? []
    list.push(chip)
    byYear.set(chip.year, list)
  }

  const columns: HighlightColumn[] = []
  for (const year of [...byYear.keys()].sort((a, b) => a - b)) {
    const x = yearToX(year, viewport, plotWidth, scaleMode)
    if (x < innerLeft - 40 || x > innerRight + 40) continue

    const sorted = [...(byYear.get(year) ?? [])].sort((a, b) =>
      a.title.localeCompare(b.title),
    )
    let items = sorted
    let overflow: HighlightChip[] = []
    if (sorted.length > maxPerColumn) {
      items = sorted.slice(0, maxPerColumn - 1)
      overflow = sorted.slice(maxPerColumn - 1)
    }

    columns.push({ year, x, items, overflow })
  }

  return { columns, zoneTop, zoneBottom }
}

function HighlightChipButton({
  chip,
  showYear,
  onSelectYear,
}: {
  chip: HighlightChip
  showYear: boolean
  onSelectYear?: (year: number) => void
}) {
  return (
    <button
      type="button"
      className={`segment-expand-highlight segment-expand-highlight--${chip.kind}`}
      title={`${chip.year}: ${chip.title}${chip.subtitle ? ` — ${chip.subtitle}` : ''}`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation()
        onSelectYear?.(chip.year)
      }}
    >
      {showYear ? (
        <span className="segment-expand-highlight-year">{formatTickYear(chip.year)}</span>
      ) : null}
      <span className="segment-expand-highlight-icon" aria-hidden>
        <DetailEventIcon kind={chip.kind} size={13} />
      </span>
      <span className="segment-expand-highlight-body">
        <span className="segment-expand-highlight-kind">{detailKindLabel(chip.kind)}</span>
        <span className="segment-expand-highlight-title">{chip.subtitle ?? chip.title}</span>
      </span>
    </button>
  )
}

/**
 * Infographic-style key highlights anchored to year grid lines.
 * Same-year events stack vertically; overflow collapses to “more…”.
 */
export function SegmentExpandHighlights({
  events,
  bounds,
  viewport,
  scaleMode,
  plotWidth,
  tierLabelWidth,
  onSelectYear,
  onHoverChange,
}: SegmentExpandHighlightsProps) {
  const [moreOpenYear, setMoreOpenYear] = useState<number | null>(null)

  const layoutKey = `${bounds.parent.node.id}:${events.length}:${viewport.timeMin}:${viewport.timeMax}:${plotWidth}`
  useEffect(() => {
    setMoreOpenYear(null)
  }, [layoutKey])

  useEffect(() => {
    return () => onHoverChange?.(false)
  }, [onHoverChange])

  const { columns, zoneTop, zoneBottom } = useMemo(
    () =>
      layoutHighlightColumns(
        events,
        bounds,
        viewport,
        scaleMode,
        plotWidth,
        tierLabelWidth,
      ),
    [events, bounds, viewport, scaleMode, plotWidth, tierLabelWidth],
  )

  if (columns.length === 0 && !onHoverChange) return null

  const hoverLeft = Math.max(bounds.x0, tierLabelWidth)
  const hoverWidth = Math.max(0, bounds.x1 - hoverLeft)

  return (
    <>
      <div
        className="segment-expand-hover-band"
        aria-hidden
        style={{
          top: bounds.yTop,
          left: hoverLeft,
          width: hoverWidth,
          height: Math.max(bounds.parent.barHeight + 48, columns.length > 0 ? 72 : 40),
        }}
        onPointerEnter={() => onHoverChange?.(true)}
        onPointerLeave={() => onHoverChange?.(false)}
      />

      {columns.length > 0 ? (
      <div
        className="segment-expand-highlights"
        aria-label="Key highlights"
        onPointerEnter={() => onHoverChange?.(true)}
        onPointerLeave={() => onHoverChange?.(false)}
      >
        {columns.map((col) => {
          const stackHeight =
            COLUMN_TOP_PAD + (col.items.length + (col.overflow.length > 0 ? 1 : 0)) * CHIP_STEP
          const lineHeight = Math.min(stackHeight, zoneBottom - zoneTop)

          return (
            <div
              key={col.year}
              className="segment-expand-highlight-column"
              style={{ left: col.x, top: zoneTop }}
            >
              <span className="segment-expand-highlight-yearline" style={{ height: lineHeight }} />
              <div className="segment-expand-highlight-stack">
                {col.items.map((chip, index) => (
                  <HighlightChipButton
                    key={chip.id}
                    chip={chip}
                    showYear={index === 0}
                    onSelectYear={onSelectYear}
                  />
                ))}
                {col.overflow.length > 0 ? (
                  <button
                    type="button"
                    className="segment-expand-highlight segment-expand-highlight--more"
                    title={col.overflow.map((c) => c.title).join('\n')}
                    aria-expanded={moreOpenYear === col.year}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation()
                      setMoreOpenYear((prev) => (prev === col.year ? null : col.year))
                    }}
                  >
                    <span className="segment-expand-highlight-icon segment-expand-highlight-icon--more">
                      +{col.overflow.length}
                    </span>
                    <span className="segment-expand-highlight-body">
                      <span className="segment-expand-highlight-kind">More</span>
                      <span className="segment-expand-highlight-title">…</span>
                    </span>
                  </button>
                ) : null}
              </div>
              {moreOpenYear === col.year && col.overflow.length > 0 ? (
                <div
                  className="segment-expand-highlight-overflow"
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  {col.overflow.map((chip) => (
                    <HighlightChipButton
                      key={chip.id}
                      chip={chip}
                      showYear={false}
                      onSelectYear={(y) => {
                        onSelectYear?.(y)
                        setMoreOpenYear(null)
                      }}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
      ) : null}
    </>
  )
}
