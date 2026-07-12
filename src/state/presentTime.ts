const DAYS_PER_YEAR = 365.25
export const DAY_YEARS = 1 / DAYS_PER_YEAR

/** Astronomical year fraction for any calendar instant (Jan 1 = whole year). */
export function dateToFractionalYear(date: Date): number {
  const y = date.getFullYear()
  const start = Date.UTC(y, 0, 1)
  const end = Date.UTC(y + 1, 0, 1)
  return y + (date.getTime() - start) / Math.max(end - start, 1)
}

/** Current instant on the timeline axis (includes month/day position). */
export function presentFractionalYear(now = new Date()): number {
  return dateToFractionalYear(now)
}

/** Integer calendar year (catalog bounds, living-person end years). */
export function presentCalendarYear(now = new Date()): number {
  return now.getFullYear()
}

export function isNearPresent(time: number, toleranceYears = DAY_YEARS / 2): boolean {
  return Math.abs(time - presentFractionalYear()) <= toleranceYears
}

/** Short label for the Now marker on sub-year zoom (e.g. "Now · Jul 12"). */
export function presentNowLabel(now = new Date(), locale?: string): string {
  const loc = locale ?? (typeof navigator !== 'undefined' ? navigator.language : 'en')
  try {
    const date = new Intl.DateTimeFormat(loc, { month: 'short', day: 'numeric' }).format(now)
    return `Now · ${date}`
  } catch {
    return 'Now'
  }
}
