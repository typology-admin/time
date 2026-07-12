import { getLocale, messagesFor } from '../i18n'

function isLeapYear(year: number): boolean {
  const y = Math.abs(Math.trunc(year))
  if (y % 400 === 0) return true
  if (y % 100 === 0) return false
  return y % 4 === 0
}

/** Map astronomical year fraction to UTC calendar date (Jan 1 origin). */
export function astronomicalYearToDate(fractionalYear: number): Date {
  const year = Math.trunc(fractionalYear)
  const frac = fractionalYear - year
  const daysInYear = isLeapYear(year) ? 366 : 365
  const dayIndex = Math.min(daysInYear - 1, Math.max(0, Math.round(frac * daysInYear)))
  return new Date(Date.UTC(year, 0, 1 + dayIndex))
}

/** Bottom-axis label for sub-year zoom spans. */
export function formatCalendarTick(fractionalYear: number, spanYears: number): string {
  const date = astronomicalYearToDate(fractionalYear)
  const locale = getLocale()
  if (spanYears <= 14 / 365.25) {
    return date.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' })
  }
  if (spanYears <= 4 / 12) {
    return date.toLocaleDateString(locale, { month: 'short', day: 'numeric' })
  }
  return date.toLocaleDateString(locale, { month: 'short', year: 'numeric' })
}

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
