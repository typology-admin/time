import { useEffect, useState } from 'react'
import type { PersonalSegment } from '../../data/types/personalSegment'
import { formatYearPlain, parseYearInput } from '../../state/formatYear'
import { presentCalendarYear } from '../../state/lod/zoomToLod'
import { DEFAULT_TIMEFRAME_LABEL } from '../../state/personalSegment'
import { NavIconButton } from './NavIconButton'
import { IconEye, IconInfo, IconSave, IconShare, IconTrash, IconZoomFit } from './navIcons'

const TIMEFRAME_MIN = 0
const TIMEFRAME_MAX = presentCalendarYear()
const DEFAULT_START_YEAR = 0

function clampYear(year: number) {
  return Math.min(TIMEFRAME_MAX, Math.max(TIMEFRAME_MIN, Math.round(year)))
}

export interface PersonalSegmentControlsProps {
  personalSegment: PersonalSegment | null
  onApply: (segment: PersonalSegment) => void
  onClear: () => void
  onZoomTo?: (segment: PersonalSegment) => void
  onShare?: (segment: PersonalSegment) => void
}

export function PersonalSegmentControls({
  personalSegment,
  onApply,
  onClear,
  onZoomTo,
  onShare,
}: PersonalSegmentControlsProps) {
  const [birth, setBirth] = useState(String(DEFAULT_START_YEAR))
  const [end, setEnd] = useState(String(presentCalendarYear()))
  const [label, setLabel] = useState(DEFAULT_TIMEFRAME_LABEL)
  const [enabled, setEnabled] = useState(true)
  const [shareNote, setShareNote] = useState<string | null>(null)
  const [prevPersonalSegment, setPrevPersonalSegment] = useState(personalSegment)
  if (personalSegment !== prevPersonalSegment) {
    setPrevPersonalSegment(personalSegment)
    if (personalSegment) {
      setBirth(String(Math.round(personalSegment.birthYear)))
      setEnd(String(Math.round(personalSegment.endYear)))
      setLabel(personalSegment.label ?? DEFAULT_TIMEFRAME_LABEL)
      setEnabled(personalSegment.enabled !== false)
    } else {
      setBirth(String(DEFAULT_START_YEAR))
      setEnd(String(presentCalendarYear()))
      setLabel(DEFAULT_TIMEFRAME_LABEL)
      setEnabled(true)
    }
  }

  const buildSegment = (): PersonalSegment | null => {
    const birthYear = parseYearInput(birth)
    const endYear = parseYearInput(end)
    if (birthYear == null || endYear == null) return null
    if (endYear < birthYear) return null
    return {
      birthYear,
      endYear,
      label: label.trim() || DEFAULT_TIMEFRAME_LABEL,
      enabled,
    }
  }

  const apply = () => {
    const seg = buildSegment()
    if (seg) {
      onApply(seg)
      setShareNote(null)
    }
  }

  const zoom = () => {
    const seg = buildSegment()
    if (seg && onZoomTo) onZoomTo(seg)
  }

  const share = () => {
    const seg = buildSegment()
    if (!seg || !onShare) return
    onApply(seg)
    onShare(seg)
    setShareNote('Link copied')
    window.setTimeout(() => setShareNote(null), 2400)
  }

  const segmentEquals = (a: PersonalSegment, b: PersonalSegment) =>
    a.birthYear === b.birthYear &&
    a.endYear === b.endYear &&
    (a.label ?? DEFAULT_TIMEFRAME_LABEL) === (b.label ?? DEFAULT_TIMEFRAME_LABEL) &&
    (a.enabled !== false) === (b.enabled !== false)

  useEffect(() => {
    const birthYear = parseYearInput(birth)
    const endYear = parseYearInput(end)
    if (birthYear == null || endYear == null || endYear < birthYear) return
    const seg: PersonalSegment = {
      birthYear,
      endYear,
      label: label.trim() || DEFAULT_TIMEFRAME_LABEL,
      enabled,
    }
    if (personalSegment && segmentEquals(personalSegment, seg)) return
    const t = window.setTimeout(() => onApply(seg), 350)
    return () => clearTimeout(t)
  }, [birth, end, label, enabled, personalSegment, onApply])

  const birthYearValue = parseYearInput(birth)
  const endYearValue = parseYearInput(end)
  const sliderStart = clampYear(birthYearValue ?? DEFAULT_START_YEAR)
  const sliderEnd = clampYear(Math.max(endYearValue ?? presentCalendarYear(), sliderStart))
  const sliderRange = TIMEFRAME_MAX - TIMEFRAME_MIN
  const startPct = ((sliderStart - TIMEFRAME_MIN) / sliderRange) * 100
  const endPct = ((sliderEnd - TIMEFRAME_MIN) / sliderRange) * 100

  return (
    <div className="timeline-personal-segment">
      <div className="timeline-personal-segment-heading">
        <span className="timeline-time-window-label">Timeframe</span>
        <span className="timeline-hover-tooltip">
          <button
            type="button"
            className="timeline-hover-tooltip-trigger"
            aria-label="Timeframe help"
            aria-describedby="timeframe-hint-tooltip"
          >
            <IconInfo size={14} />
          </button>
          <span
            id="timeframe-hint-tooltip"
            role="tooltip"
            className="timeline-personal-segment-hint timeline-hover-tooltip-bubble"
          >
            Updates on the timeline as you type. Share the link to send this timeframe to someone
            else.
          </span>
        </span>
      </div>
      <label className="timeline-time-window-field timeline-personal-segment-label-field">
        <span className="timeline-time-window-field-label">Label</span>
        <input
          type="text"
          className="timeline-time-window-input"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={48}
          aria-label="Timeframe label"
        />
      </label>
      <div className="timeline-time-window-fields timeline-time-window-fields--stacked">
        <div className="timeline-time-window-minimap">
          <div className="timeline-time-window-minimap-head">
            <span className="timeline-time-window-field-label">Timeframe range</span>
            <span className="timeline-time-window-minimap-range">
              {formatYearPlain(sliderStart)} - {formatYearPlain(sliderEnd)}
            </span>
          </div>
          <div className="timeline-time-window-slider-wrap">
            <div className="timeline-time-window-slider-track" aria-hidden />
            <div
              className="timeline-time-window-slider-lens"
              aria-hidden
              style={{
                left: '0%',
                width: `${Math.max(endPct, 1)}%`,
              }}
            />
            <input
              type="range"
              min={TIMEFRAME_MIN}
              max={TIMEFRAME_MAX}
              step={1}
              className="timeline-time-window-slider timeline-time-window-slider--start"
              value={sliderStart}
              onChange={(e) => {
                const next = clampYear(Number(e.target.value))
                setBirth(String(Math.min(next, sliderEnd)))
              }}
              aria-label="Timeframe start slider"
            />
            <input
              type="range"
              min={TIMEFRAME_MIN}
              max={TIMEFRAME_MAX}
              step={1}
              className="timeline-time-window-slider timeline-time-window-slider--end"
              value={sliderEnd}
              onChange={(e) => {
                const next = clampYear(Number(e.target.value))
                setEnd(String(Math.max(next, sliderStart)))
              }}
              aria-label="Timeframe end slider"
            />
          </div>
          <div className="timeline-time-window-annotations">
            <span className="timeline-time-window-annotation" style={{ left: `${startPct}%` }}>
              {formatYearPlain(sliderStart)}
            </span>
            <span className="timeline-time-window-annotation" style={{ left: `${endPct}%` }}>
              {formatYearPlain(sliderEnd)}
            </span>
          </div>
        </div>
        <div className="timeline-time-window-fields">
          <label className="timeline-time-window-field">
            <span className="timeline-time-window-field-label">Start</span>
            <input
              type="text"
              inputMode="numeric"
              className="timeline-time-window-input"
              value={birth}
              onChange={(e) => setBirth(e.target.value)}
              placeholder="0"
              aria-label="Timeframe start year"
            />
          </label>
          <span className="timeline-time-window-sep" aria-hidden>
            –
          </span>
          <label className="timeline-time-window-field">
            <span className="timeline-time-window-field-label">End</span>
            <input
              type="text"
              inputMode="numeric"
              className="timeline-time-window-input"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              placeholder={String(presentCalendarYear())}
              aria-label="Timeframe end year"
            />
          </label>
        </div>
      </div>
      <div className="timeline-personal-segment-toolbar">
        <NavIconButton
          label={enabled ? 'Hide on timeline' : 'Show on timeline'}
          active={enabled}
          onClick={() => setEnabled((v) => !v)}
        >
          <IconEye off={!enabled} />
        </NavIconButton>
        <NavIconButton label="Save timeframe" onClick={apply}>
          <IconSave />
        </NavIconButton>
        {onShare ? (
          <NavIconButton label="Copy share link" onClick={share}>
            <IconShare />
          </NavIconButton>
        ) : null}
        {onZoomTo ? (
          <NavIconButton label="Zoom to timeframe" onClick={zoom}>
            <IconZoomFit />
          </NavIconButton>
        ) : null}
        {personalSegment ? (
          <NavIconButton label="Clear timeframe" onClick={onClear}>
            <IconTrash />
          </NavIconButton>
        ) : null}
      </div>
      {shareNote ? <p className="timeline-personal-segment-share-note">{shareNote}</p> : null}
    </div>
  )
}
