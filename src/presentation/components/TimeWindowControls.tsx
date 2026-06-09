import { useState } from 'react'
import type { TimeWindow } from '../../data/types/timeWindow'
import { parseYearInput } from '../../state/formatYear'

export interface TimeWindowControlsProps {
  timeWindow: TimeWindow | null
  viewportMin: number
  viewportMax: number
  onApply: (window: TimeWindow) => void
  onClear: () => void
}

export function TimeWindowControls({
  timeWindow,
  viewportMin,
  viewportMax,
  onApply,
  onClear,
}: TimeWindowControlsProps) {
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')

  const [prevDeps, setPrevDeps] = useState({ timeWindow, viewportMin, viewportMax })
  if (
    timeWindow !== prevDeps.timeWindow ||
    viewportMin !== prevDeps.viewportMin ||
    viewportMax !== prevDeps.viewportMax
  ) {
    setPrevDeps({ timeWindow, viewportMin, viewportMax })
    if (timeWindow) {
      setStart(String(Math.round(timeWindow.timeMin)))
      setEnd(String(Math.round(timeWindow.timeMax)))
    } else {
      setStart(String(Math.round(viewportMin)))
      setEnd(String(Math.round(viewportMax)))
    }
  }

  const apply = () => {
    const a = parseYearInput(start)
    const b = parseYearInput(end)
    if (a == null || b == null) return
    onApply({ timeMin: Math.min(a, b), timeMax: Math.max(a, b) })
  }

  return (
    <div className="timeline-time-window">
      <span className="timeline-time-window-label">Time window</span>
      <div className="timeline-time-window-fields">
        <label className="timeline-time-window-field">
          <span className="timeline-time-window-field-label">Start</span>
          <input
            type="text"
            inputMode="numeric"
            className="timeline-time-window-input"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            placeholder="1984"
            aria-label="Time window start year"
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
            placeholder="2026"
            aria-label="Time window end year"
          />
        </label>
      </div>
      <div className="timeline-time-window-actions">
        <button type="button" className="timeline-nav-btn timeline-time-window-apply" onClick={apply}>
          Apply
        </button>
        {timeWindow ? (
          <button type="button" className="timeline-nav-btn timeline-time-window-clear" onClick={onClear}>
            Clear
          </button>
        ) : null}
      </div>
    </div>
  )
}
