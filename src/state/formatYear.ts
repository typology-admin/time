import { getLocale } from '../i18n'
import { messagesFor } from '../i18n'

/** Calendar year without thousands separators (1984, not 1,984). */
export function formatYearPlain(year: number): string {
  const y = Math.round(year)
  const bce = messagesFor(getLocale()).dates.bce
  if (y < 0) return `${Math.abs(y)} ${bce}`
  if (y === 0) return '0'
  return String(y)
}

/** Compact segment span for badges and labels. */
export function formatTimeRange(start: number, end: number): string {
  const a = formatYearPlain(start)
  const b = formatYearPlain(end)
  return a === b ? a : `${a}–${b}`
}

export function parseYearInput(raw: string): number | null {
  const trimmed = raw.trim().replace(/,/g, '')
  if (!trimmed) return null
  const n = Number(trimmed)
  return Number.isFinite(n) ? Math.round(n) : null
}
