import type { ViewportBounds } from '../../data/types/timeline'
import type { ChronicleMoment, ChronicleMomentKind } from '../../data/chronicleMoments'
import { getLocale, messagesFor } from '../../i18n'
import { interpolate } from '../../i18n/interpolate'
import { formatYearPlain } from '../../state/formatYear'

export type ChronicleOffset = 1 | 10 | 100

export interface ChronicleIdea {
  yearsAgo: ChronicleOffset
  anchorYear: number
  calendarYear: number
  month: number
  day: number
  dateLabel: string
  headline: string
  subhead: string
  viewport: ViewportBounds
  moments: ChronicleMoment[]
}

const HALF_SPAN: Record<ChronicleOffset, number> = {
  1: 1.5,
  10: 8,
  100: 25,
}

export function chronicleDate(yearsAgo: ChronicleOffset): Date {
  const now = new Date()
  return new Date(now.getFullYear() - yearsAgo, now.getMonth(), now.getDate())
}

export function chronicleAnchorYear(yearsAgo: ChronicleOffset): number {
  const date = chronicleDate(yearsAgo)
  const y = date.getFullYear()
  const start = new Date(y, 0, 1).getTime()
  const end = new Date(y, 11, 31, 23, 59, 59, 999).getTime()
  return y + (date.getTime() - start) / Math.max(end - start, 1)
}

export function chronicleViewport(yearsAgo: ChronicleOffset): ViewportBounds {
  const center = chronicleAnchorYear(yearsAgo)
  const half = HALF_SPAN[yearsAgo]
  return {
    timeMin: Math.round(center - half),
    timeMax: Math.round(center + half),
  }
}

function formatChronicleDate(date: Date, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric' }).format(date)
  } catch {
    return `${date.getMonth() + 1}/${date.getDate()}`
  }
}

export function formatChronicleMomentDate(
  moment: ChronicleMoment,
  locale: string,
  yearOnlyLabel: string,
): string {
  if (moment.precision === 'day' && moment.month != null && moment.day != null) {
    try {
      return new Intl.DateTimeFormat(locale, {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(Math.round(moment.year), moment.month - 1, moment.day))
    } catch {
      return `${moment.month}/${moment.day}/${Math.round(moment.year)}`
    }
  }
  return `${yearOnlyLabel} ${formatYearPlain(moment.year)}`
}

export function buildChronicleIdeaBase(yearsAgo: ChronicleOffset): Omit<ChronicleIdea, 'moments' | 'subhead'> & {
  subhead?: string
} {
  const locale = getLocale()
  const m = messagesFor(locale).modals.chronicles
  const date = chronicleDate(yearsAgo)
  const calendarYear = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const anchorYear = chronicleAnchorYear(yearsAgo)
  const dateLabel = formatChronicleDate(date, locale)
  const viewport = chronicleViewport(yearsAgo)
  const yearLabel = formatYearPlain(calendarYear)

  const headline =
    yearsAgo === 1
      ? interpolate(m.headlineOneYear, { date: dateLabel, year: yearLabel })
      : interpolate(m.headlineYearsAgo, {
          years: yearsAgo,
          date: dateLabel,
          year: yearLabel,
        })

  return {
    yearsAgo,
    anchorYear,
    calendarYear,
    month,
    day,
    dateLabel,
    headline,
    viewport,
  }
}

/** @deprecated Use `useChronicleIdea` for API-backed highlights. */
export function buildChronicleIdea(yearsAgo: ChronicleOffset): ChronicleIdea {
  const base = buildChronicleIdeaBase(yearsAgo)
  const locale = getLocale()
  const m = messagesFor(locale).modals.chronicles
  const viewport = base.viewport
  return {
    ...base,
    subhead: interpolate(m.subhead, {
      count: 0,
      date: base.dateLabel,
      year: formatYearPlain(base.calendarYear),
      window: `${formatYearPlain(viewport.timeMin)}–${formatYearPlain(viewport.timeMax)}`,
    }),
    moments: [],
  }
}

export function parseChronicleOffset(raw: string | null | undefined): ChronicleOffset | null {
  if (raw === '1' || raw === '10' || raw === '100') return Number(raw) as ChronicleOffset
  return null
}

export function chronicleKindLabel(
  kind: ChronicleMomentKind,
  labels: Record<ChronicleMomentKind, string>,
): string {
  return labels[kind]
}
