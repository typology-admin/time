import type { PersonalSegment } from '../data/types/personalSegment'
import type { TimeScaleMode, ViewportBounds } from '../data/types/timeline'
import { DEEP_TIME_MIN, presentCalendarYear } from './lod/zoomToLod'
import { yearToX } from './timeAxis'
import { parseAppHash } from './viewportHash'

const STORAGE_KEY = 'time-personal-segment'

export const DEFAULT_TIMEFRAME_LABEL = 'Unnamed timeframe'

function isValidSegment(raw: unknown): raw is PersonalSegment {
  if (!raw || typeof raw !== 'object') return false
  const s = raw as PersonalSegment
  return (
    Number.isFinite(s.birthYear) &&
    Number.isFinite(s.endYear) &&
    s.endYear >= s.birthYear &&
    s.birthYear >= DEEP_TIME_MIN &&
    s.endYear <= presentCalendarYear() + 120
  )
}

export function readPersonalSegmentFromHash(): PersonalSegment | null {
  if (typeof window === 'undefined') return null
  const hash = parseAppHash(window.location.hash)
  return hash.timeframe ?? null
}

export function readPersonalSegment(): PersonalSegment | null {
  const fromHash = readPersonalSegmentFromHash()
  if (fromHash) return fromHash
  return readPersonalSegmentStorage()
}

function readPersonalSegmentStorage(): PersonalSegment | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isValidSegment(parsed)) return null
    return {
      birthYear: Math.round(parsed.birthYear),
      endYear: Math.round(parsed.endYear),
      label: typeof parsed.label === 'string' ? parsed.label.slice(0, 48) : undefined,
      enabled: parsed.enabled !== false,
    }
  } catch {
    return null
  }
}

export function writePersonalSegment(segment: PersonalSegment | null): void {
  try {
    if (!segment) {
      localStorage.removeItem(STORAGE_KEY)
      return
    }
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        birthYear: Math.round(segment.birthYear),
        endYear: Math.round(segment.endYear),
        label: segment.label?.trim() || undefined,
        enabled: segment.enabled !== false,
      }),
    )
  } catch {
    /* quota / private mode */
  }
}

/** Pixel span of the timeframe on the plot (null when off-screen or too narrow). */
export function personalSegmentBandPx(
  segment: PersonalSegment,
  viewport: ViewportBounds,
  scaleMode: TimeScaleMode,
  plotWidth: number,
): { left: number; right: number; fadePx: number } | null {
  if (plotWidth <= 0) return null
  const x0 = yearToX(segment.birthYear, viewport, plotWidth, scaleMode)
  const x1 = yearToX(segment.endYear, viewport, plotWidth, scaleMode)
  const left = Math.max(0, Math.min(x0, x1))
  const right = Math.min(plotWidth, Math.max(x0, x1))
  if (right - left < 1) return null
  const bandW = right - left
  const fadePx = Math.min(plotWidth * 0.1, Math.max(48, bandW * 0.06))
  return { left, right, fadePx }
}

/** True when the timeframe band would be at least a few pixels wide on the plot. */
export function timeframeVisibleInViewport(
  segment: PersonalSegment,
  viewport: ViewportBounds,
  scaleMode: TimeScaleMode,
  plotWidth: number,
  minBandPx = 6,
): boolean {
  if (plotWidth <= 0) return false
  const x0 = yearToX(segment.birthYear, viewport, plotWidth, scaleMode)
  const x1 = yearToX(segment.endYear, viewport, plotWidth, scaleMode)
  const left = Math.min(x0, x1)
  const right = Math.max(x0, x1)
  if (right - left < minBandPx) return false
  return right > 0 && left < plotWidth
}

export function defaultPersonalSegmentDraft(): PersonalSegment {
  return {
    birthYear: 0,
    endYear: presentCalendarYear(),
    label: DEFAULT_TIMEFRAME_LABEL,
    enabled: true,
  }
}
