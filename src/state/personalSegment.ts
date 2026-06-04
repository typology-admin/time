import type { PersonalSegment } from '../data/types/personalSegment'
import { PRESENT_YEAR } from './lod/zoomToLod'
import { parseAppHash } from './viewportHash'

const STORAGE_KEY = 'time-personal-segment'

function isValidSegment(raw: unknown): raw is PersonalSegment {
  if (!raw || typeof raw !== 'object') return false
  const s = raw as PersonalSegment
  return (
    Number.isFinite(s.birthYear) &&
    Number.isFinite(s.endYear) &&
    s.endYear >= s.birthYear &&
    s.birthYear >= -500_000 &&
    s.endYear <= PRESENT_YEAR + 120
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

export function defaultPersonalSegmentDraft(): PersonalSegment {
  return {
    birthYear: 1990,
    endYear: PRESENT_YEAR,
    label: 'My life',
    enabled: true,
  }
}
