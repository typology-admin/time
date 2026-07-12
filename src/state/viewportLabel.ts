import type { ZoomState } from '../data/types/timeline'
import { DAY_YEARS, MONTH_YEARS, WEEK_YEARS } from './timeAxis'
import { ZOOM_SNAPS } from './lod/zoomSnaps'

export function formatYearHuman(year: number): string {
  const y = Math.round(year)
  if (y < 0) return `${Math.abs(y)} BCE`
  if (y === 0) return 'year 0'
  return `${y} CE`
}

function formatSpanHuman(spanYears: number): string {
  const span = Math.abs(spanYears)
  if (span >= 1_000_000_000) return `${(span / 1_000_000_000).toFixed(1)} billion years`
  if (span >= 1_000_000) return `${(span / 1_000_000).toFixed(1)} million years`
  if (span >= 10_000) return `${Math.round(span / 1_000)} thousand years`
  if (span >= 1) return `${Math.round(span)} years`
  if (span >= MONTH_YEARS * 0.9) return `${Math.max(1, Math.round(span / MONTH_YEARS))} months`
  if (span >= WEEK_YEARS * 0.9) return `${Math.max(1, Math.round(span / WEEK_YEARS))} weeks`
  if (span >= DAY_YEARS * 0.9) return `${Math.max(1, Math.round(span / DAY_YEARS))} days`
  return 'under 1 day'
}

export function describeViewport(zoom: ZoomState): string {
  const { timeMin, timeMax } = zoom.viewport
  const span = timeMax - timeMin
  const snap = ZOOM_SNAPS[zoom.snapIndex]
  const axis =
    zoom.scaleMode === 'log'
      ? 'Logarithmic axis (compresses deep time)'
      : 'Linear axis (equal years across the width)'

  if (snap?.key === 'billions') {
    return `${snap.label} · ${axis} · from the Big Bang to today`
  }

  const from = formatYearHuman(timeMin)
  const to = formatYearHuman(timeMax)
  return `${snap?.label ?? zoom.snapLabel} · ${from} → ${to} · ${formatSpanHuman(span)} on screen`
}

/** 0–100% positions for zoom snap labels (log-spaced by visible span). */
export function zoomSnapLabelPositions(): number[] {
  const logs = ZOOM_SNAPS.map((s) => Math.log10(Math.max(s.spanYears, 1)))
  const min = logs[0]
  const max = logs[logs.length - 1]
  const span = max - min || 1
  return logs.map((l) => ((l - min) / span) * 100)
}
