import { getLocale, messagesFor } from '../i18n'

/**
 * ECMAScript Date can only represent ~±1e8 days from 1970-01-01
 * (roughly years −271821 … 275760). Outside that, Date.UTC is Invalid Date.
 */
export const MIN_DATE_SAFE_YEAR = -271_820
export const MAX_DATE_SAFE_YEAR = 275_760

export function isDateSafeYear(year: number): boolean {
  if (!Number.isFinite(year)) return false
  const y = Math.trunc(year)
  return y >= MIN_DATE_SAFE_YEAR && y <= MAX_DATE_SAFE_YEAR
}

function isLeapYear(year: number): boolean {
  const y = Math.abs(Math.trunc(year))
  if (y % 400 === 0) return true
  if (y % 100 === 0) return false
  return y % 4 === 0
}

/** Map astronomical year fraction to UTC calendar date (Jan 1 origin). */
export function astronomicalYearToDate(fractionalYear: number): Date {
  if (!isDateSafeYear(fractionalYear)) {
    return new Date(Number.NaN)
  }
  const year = Math.trunc(fractionalYear)
  const frac = fractionalYear - year
  const daysInYear = isLeapYear(year) ? 366 : 365
  const dayIndex = Math.min(daysInYear - 1, Math.max(0, Math.round(frac * daysInYear)))
  return new Date(Date.UTC(year, 0, 1 + dayIndex))
}

/** Bottom-axis label for sub-year zoom spans. */
export function formatCalendarTick(fractionalYear: number, spanYears: number): string {
  if (!isDateSafeYear(fractionalYear)) {
    return formatYearPlain(fractionalYear)
  }
  const date = astronomicalYearToDate(fractionalYear)
  if (Number.isNaN(date.getTime())) {
    return formatYearPlain(fractionalYear)
  }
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
  if (!Number.isFinite(year)) return '—'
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
