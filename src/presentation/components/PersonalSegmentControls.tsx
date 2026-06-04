import { useEffect, useState } from 'react'
import type { PersonalSegment } from '../../data/types/personalSegment'
import { parseYearInput } from '../../state/formatYear'
import { PRESENT_YEAR } from '../../state/lod/zoomToLod'
import { NavIconButton } from './NavIconButton'
import { IconEye, IconSave, IconShare, IconTrash, IconZoomFit } from './navIcons'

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
  const [birth, setBirth] = useState('')
  const [end, setEnd] = useState('')
  const [label, setLabel] = useState('My life')
  const [enabled, setEnabled] = useState(true)
  const [shareNote, setShareNote] = useState<string | null>(null)

  useEffect(() => {
    if (personalSegment) {
      setBirth(String(Math.round(personalSegment.birthYear)))
      setEnd(String(Math.round(personalSegment.endYear)))
      setLabel(personalSegment.label ?? 'My life')
      setEnabled(personalSegment.enabled !== false)
    } else {
      setBirth('')
      setEnd(String(PRESENT_YEAR))
      setLabel('My life')
      setEnabled(true)
    }
  }, [personalSegment])

  const buildSegment = (): PersonalSegment | null => {
    const birthYear = parseYearInput(birth)
    const endYear = parseYearInput(end)
    if (birthYear == null || endYear == null) return null
    if (endYear < birthYear) return null
    return {
      birthYear,
      endYear,
      label: label.trim() || 'My life',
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

  return (
    <div className="timeline-personal-segment">
      <span className="timeline-time-window-label">Timeframe</span>
      <p className="timeline-personal-segment-hint">
        Share the link to show this timeframe — saved locally until you share or copy.
      </p>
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
      <div className="timeline-time-window-fields">
        <label className="timeline-time-window-field">
          <span className="timeline-time-window-field-label">Start</span>
          <input
            type="text"
            inputMode="numeric"
            className="timeline-time-window-input"
            value={birth}
            onChange={(e) => setBirth(e.target.value)}
            placeholder="1990"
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
            placeholder={String(PRESENT_YEAR)}
            aria-label="Timeframe end year"
          />
        </label>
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
