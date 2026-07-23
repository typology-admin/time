import { useEffect, useMemo, useRef, useState } from 'react'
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
  /** Hovered highlight year, or null when pointer leaves highlights. */
  onHoverYearChange?: (year: number | null) => void
  /** Extra pixels needed below the parent bar when “more” stacks are open. */
  onRevealHeightChange?: (extraPx: number) => void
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
  yearEnd: number
  x: number
  items: HighlightChip[]
  overflow: HighlightChip[]
}

/** Must match `.segment-expand-highlight` width in CSS. */
const CHIP_WIDTH_PX = 72
export const HIGHLIGHT_CHIP_STEP = 48
const COLUMN_TOP_PAD = 10
const MIN_COLUMN_GAP_PX = CHIP_WIDTH_PX + 10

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
  revealedYears: ReadonlySet<number>,
): { columns: HighlightColumn[]; zoneTop: number; zoneBottom: number } {
  const innerLeft = Math.max(bounds.x0, tierLabelWidth) + 6
  const innerRight = Math.min(bounds.x1, plotWidth) - 6
  const zoneTop = bounds.yTop + bounds.parent.barHeight + 8
  const zoneBottom = bounds.detailsBottom - 8
  const zoneHeight = Math.max(zoneBottom - zoneTop, HIGHLIGHT_CHIP_STEP)
  const maxPerColumn = Math.max(
    1,
    Math.floor((zoneHeight - COLUMN_TOP_PAD) / HIGHLIGHT_CHIP_STEP),
  )

  const chips: HighlightChip[] = []
  for (const e of events) {
    if (!isHighlightDetailKind(e.kind)) continue
    const chip = highlightChipFromEvent(e)
    const x = yearToX(chip.year, viewport, plotWidth, scaleMode)
    if (x < innerLeft - 40 || x > innerRight + 40) continue
    chips.push(chip)
  }

  chips.sort((a, b) => a.year - b.year || a.title.localeCompare(b.title))

  type Draft = { year: number; yearEnd: number; x: number; chips: HighlightChip[] }
  const drafts: Draft[] = []
  for (const chip of chips) {
    const x = yearToX(chip.year, viewport, plotWidth, scaleMode)
    const prev = drafts[drafts.length - 1]
    if (prev && x - prev.x < MIN_COLUMN_GAP_PX) {
      prev.chips.push(chip)
      prev.yearEnd = chip.year
      continue
    }
    drafts.push({ year: chip.year, yearEnd: chip.year, x, chips: [chip] })
  }

  const columns: HighlightColumn[] = drafts.map((d) => {
    if (revealedYears.has(d.year) || d.chips.length <= maxPerColumn) {
      return {
        year: d.year,
        yearEnd: d.yearEnd,
        x: d.x,
        items: [...d.chips],
        overflow: [],
      }
    }
    const visibleCount = Math.max(1, maxPerColumn - 1)
    return {
      year: d.year,
      yearEnd: d.yearEnd,
      x: d.x,
      items: d.chips.slice(0, visibleCount),
      overflow: d.chips.slice(visibleCount),
    }
  })

  return { columns, zoneTop, zoneBottom }
}

function columnYearLabel(col: HighlightColumn): string {
  if (col.yearEnd === col.year) return formatTickYear(col.year)
  return `${formatTickYear(col.year)}–${formatTickYear(col.yearEnd)}`
}

function HighlightChipButton({
  chip,
  yearLabel,
  onSelectYear,
}: {
  chip: HighlightChip
  yearLabel: string | null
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
      {yearLabel ? (
        <span className="segment-expand-highlight-year">{yearLabel}</span>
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
 * “More” reveals the rest inline and grows the expanded segment vertically.
 */
export function SegmentExpandHighlights({
  events,
  bounds,
  viewport,
  scaleMode,
  plotWidth,
  tierLabelWidth,
  onSelectYear,
  onHoverYearChange,
  onRevealHeightChange,
}: SegmentExpandHighlightsProps) {
  /** year → extra px reserved when that column’s “more” is open */
  const [revealByYear, setRevealByYear] = useState<Map<number, number>>(() => new Map())
  const onHoverYearChangeRef = useRef(onHoverYearChange)
  onHoverYearChangeRef.current = onHoverYearChange
  const onRevealHeightChangeRef = useRef(onRevealHeightChange)
  onRevealHeightChangeRef.current = onRevealHeightChange

  const revealedYears = useMemo(() => new Set(revealByYear.keys()), [revealByYear])
  const revealExtraPx = useMemo(() => {
    let max = 0
    for (const px of revealByYear.values()) max = Math.max(max, px)
    return max
  }, [revealByYear])

  const layoutKey = `${bounds.parent.node.id}:${events.length}:${viewport.timeMin}:${viewport.timeMax}:${plotWidth}`
  useEffect(() => {
    setRevealByYear(new Map())
  }, [layoutKey])

  useEffect(() => {
    return () => {
      onHoverYearChangeRef.current?.(null)
      onRevealHeightChangeRef.current?.(0)
    }
  }, [])

  useEffect(() => {
    onRevealHeightChangeRef.current?.(revealExtraPx)
  }, [revealExtraPx])

  const { columns, zoneTop, zoneBottom } = useMemo(
    () =>
      layoutHighlightColumns(
        events,
        bounds,
        viewport,
        scaleMode,
        plotWidth,
        tierLabelWidth,
        revealedYears,
      ),
    [events, bounds, viewport, scaleMode, plotWidth, tierLabelWidth, revealedYears],
  )

  if (columns.length === 0) return null

  return (
    <div className="segment-expand-highlights" aria-label="Key highlights">
      {columns.map((col) => {
        const revealed = revealedYears.has(col.year)
        const stackSlots = col.items.length + (col.overflow.length > 0 ? 1 : 0) + (revealed ? 1 : 0)
        const stackHeight = COLUMN_TOP_PAD + stackSlots * HIGHLIGHT_CHIP_STEP
        const lineHeight = Math.min(stackHeight, Math.max(zoneBottom - zoneTop, stackHeight))
        const multiYear = col.yearEnd !== col.year

        return (
          <div
            key={`${col.year}-${col.yearEnd}-${col.x.toFixed(1)}`}
            className="segment-expand-highlight-column"
            style={{ left: col.x, top: zoneTop }}
            onPointerEnter={() => onHoverYearChangeRef.current?.(col.year)}
            onPointerLeave={() => onHoverYearChangeRef.current?.(null)}
          >
            <span className="segment-expand-highlight-yearline" style={{ height: lineHeight }} />
            <div className="segment-expand-highlight-stack">
              {col.items.map((chip, index) => (
                <HighlightChipButton
                  key={chip.id}
                  chip={chip}
                  yearLabel={
                    index === 0
                      ? columnYearLabel(col)
                      : multiYear
                        ? formatTickYear(chip.year)
                        : null
                  }
                  onSelectYear={onSelectYear}
                />
              ))}
              {col.overflow.length > 0 ? (
                <button
                  type="button"
                  className="segment-expand-highlight segment-expand-highlight--more"
                  title={`Show ${col.overflow.length} more`}
                  aria-expanded={false}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation()
                    const extra = col.overflow.length * HIGHLIGHT_CHIP_STEP
                    setRevealByYear((prev) => new Map(prev).set(col.year, extra))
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
              {revealed ? (
                <button
                  type="button"
                  className="segment-expand-highlight segment-expand-highlight--more"
                  title="Collapse"
                  aria-expanded
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation()
                    setRevealByYear((prev) => {
                      const next = new Map(prev)
                      next.delete(col.year)
                      return next
                    })
                  }}
                >
                  <span className="segment-expand-highlight-icon segment-expand-highlight-icon--more">
                    −
                  </span>
                  <span className="segment-expand-highlight-body">
                    <span className="segment-expand-highlight-kind">Less</span>
                    <span className="segment-expand-highlight-title">…</span>
                  </span>
                </button>
              ) : null}
            </div>
          </div>
        )
      })}
    </div>
  )
}
