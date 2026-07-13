import { useEffect, useState } from 'react'
import type { PersonalSegment } from '../../data/types/personalSegment'
import { formatYearPlain, parseYearInput } from '../../state/formatYear'
import { presentCalendarYear } from '../../state/lod/zoomToLod'
import { DEFAULT_TIMEFRAME_LABEL } from '../../state/personalSegment'
import {
  clampMinimapYear,
  sliderStepToYear,
  TIMEFRAME_MINIMAP_MAX,
  TIMEFRAME_SLIDER_STEPS,
  yearToMinimapPct,
  yearToSliderStep,
} from '../../state/timeframeMinimap'
import { NavIconButton } from './NavIconButton'
import { IconEye, IconInfo, IconSave, IconShare, IconTrash, IconZoomFit } from './navIcons'

const DEFAULT_START_YEAR = 0

function labelToDraft(stored?: string): string {
  const trimmed = stored?.trim()
  if (!trimmed || trimmed === DEFAULT_TIMEFRAME_LABEL) return ''
  return trimmed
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
  const [label, setLabel] = useState('')
  const [enabled, setEnabled] = useState(true)
  const [shareNote, setShareNote] = useState<string | null>(null)
  const [draftDirty, setDraftDirty] = useState(false)
  const [prevPersonalSegment, setPrevPersonalSegment] = useState(personalSegment)
  if (personalSegment !== prevPersonalSegment) {
    setPrevPersonalSegment(personalSegment)
    if (personalSegment) {
      setBirth(String(Math.round(personalSegment.birthYear)))
      setEnd(String(Math.round(personalSegment.endYear)))
      setLabel(labelToDraft(personalSegment.label))
      setEnabled(personalSegment.enabled !== false)
      setDraftDirty(true)
    } else {
      setBirth(String(DEFAULT_START_YEAR))
      setEnd(String(presentCalendarYear()))
      setLabel('')
      setEnabled(true)
      setDraftDirty(false)
    }
  }

  const markDirty = () => setDraftDirty(true)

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
      setDraftDirty(true)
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

  const clear = () => {
    setDraftDirty(false)
    onClear()
  }

  const segmentEquals = (a: PersonalSegment, b: PersonalSegment) =>
    a.birthYear === b.birthYear &&
    a.endYear === b.endYear &&
    (a.label ?? DEFAULT_TIMEFRAME_LABEL) === (b.label ?? DEFAULT_TIMEFRAME_LABEL) &&
    (a.enabled !== false) === (b.enabled !== false)

  useEffect(() => {
    if (!personalSegment && !draftDirty) return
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
  }, [birth, end, label, enabled, personalSegment, draftDirty, onApply])

  const birthYearValue = parseYearInput(birth)
  const endYearValue = parseYearInput(end)
  const sliderStart = clampMinimapYear(birthYearValue ?? DEFAULT_START_YEAR)
  const sliderEnd = clampMinimapYear(Math.max(endYearValue ?? presentCalendarYear(), sliderStart))
  const startPct = yearToMinimapPct(sliderStart)
  const endPct = yearToMinimapPct(sliderEnd)
  const lensPadLeftPct = 5
  const lensLeft = Math.max(0, startPct - lensPadLeftPct)
  const lensWidth = Math.max(Math.min(endPct, 100) - lensLeft, 0.5)
  const appliedLabel = personalSegment
    ? personalSegment.label?.trim() || DEFAULT_TIMEFRAME_LABEL
    : null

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
      <div className="timeline-personal-segment-label-field-wrap">
        {appliedLabel ? (
          <span className="timeline-personal-segment-label-badge">
            <span className="timeline-personal-segment-label-badge-text">{appliedLabel}</span>
            <button
              type="button"
              className="timeline-personal-segment-label-badge-dismiss"
              aria-label="Remove timeframe"
              title="Remove timeframe"
              onClick={clear}
            >
              ×
            </button>
          </span>
        ) : (
          <label className="timeline-time-window-field timeline-personal-segment-label-field">
            <span className="timeline-time-window-field-label">Label</span>
            <input
              type="text"
              className="timeline-time-window-input"
              value={label}
              onChange={(e) => {
                markDirty()
                setLabel(e.target.value)
              }}
              placeholder={DEFAULT_TIMEFRAME_LABEL}
              maxLength={48}
              aria-label="Timeframe label"
            />
          </label>
        )}
      </div>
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
                left: `${lensLeft}%`,
                width: `${lensWidth}%`,
              }}
            />
            <input
              type="range"
              min={0}
              max={TIMEFRAME_SLIDER_STEPS}
              step={1}
              className="timeline-time-window-slider timeline-time-window-slider--start"
              value={yearToSliderStep(sliderStart)}
              onChange={(e) => {
                markDirty()
                const next = sliderStepToYear(Number(e.target.value))
                setBirth(String(Math.min(next, sliderEnd)))
              }}
              aria-label="Timeframe start slider"
            />
            <input
              type="range"
              min={0}
              max={TIMEFRAME_SLIDER_STEPS}
              step={1}
              className="timeline-time-window-slider timeline-time-window-slider--end"
              value={yearToSliderStep(sliderEnd)}
              onChange={(e) => {
                markDirty()
                const next = sliderStepToYear(Number(e.target.value))
                setEnd(String(Math.max(next, sliderStart)))
              }}
              aria-label="Timeframe end slider"
            />
          </div>
          <div className="timeline-time-window-annotations">
            <span className="timeline-time-window-annotation timeline-time-window-annotation--scale">
              Big Bang
            </span>
            <span
              className="timeline-time-window-annotation"
              style={{ left: `${startPct}%` }}
            >
              {formatYearPlain(sliderStart)}
            </span>
            <span
              className="timeline-time-window-annotation"
              style={{ left: `${endPct}%` }}
            >
              {formatYearPlain(sliderEnd)}
            </span>
            <span className="timeline-time-window-annotation timeline-time-window-annotation--scale timeline-time-window-annotation--end">
              {formatYearPlain(TIMEFRAME_MINIMAP_MAX)}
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
              onChange={(e) => {
                markDirty()
                setBirth(e.target.value)
              }}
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
              onChange={(e) => {
                markDirty()
                setEnd(e.target.value)
              }}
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
          onClick={() => {
            markDirty()
            setEnabled((v) => !v)
          }}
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
          <NavIconButton label="Clear timeframe" onClick={clear}>
            <IconTrash />
          </NavIconButton>
        ) : null}
      </div>
      {shareNote ? <p className="timeline-personal-segment-share-note">{shareNote}</p> : null}
    </div>
  )
}
