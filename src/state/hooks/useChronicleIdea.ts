import { useEffect, useMemo, useState } from 'react'
import { fetchChronicleInsights } from '../../data/fetchChronicleInsights'
import type { ChronicleMoment } from '../../data/chronicleMoments'
import { useLocale } from './useLocale'
import { formatYearPlain } from '../../state/formatYear'
import {
  buildChronicleIdeaBase,
  type ChronicleIdea,
  type ChronicleOffset,
} from '../../presentation/components/chronicleIdea'
import { interpolate } from '../../i18n/interpolate'

export interface ChronicleIdeaState extends ChronicleIdea {
  loading: boolean
  error: string | null
}

export function useChronicleIdea(offset: ChronicleOffset): ChronicleIdeaState {
  const { locale, t } = useLocale()
  const base = useMemo(() => buildChronicleIdeaBase(offset), [offset, locale, t])
  const [moments, setMoments] = useState<ChronicleMoment[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
  void fetchChronicleInsights(base.calendarYear, base.month, base.day, locale)
      .then((next) => {
        if (!cancelled) setMoments(next)
      })
      .catch((err) => {
        if (!cancelled) {
          setMoments([])
          setError(err instanceof Error ? err.message : 'Failed to load chronicles')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [base.calendarYear, base.month, base.day, locale])

  const subhead = useMemo(() => {
    if (loading) return t.modals.chronicles.loadingHighlights
    if (error) return t.modals.chronicles.loadError
    return interpolate(t.modals.chronicles.subhead, {
      count: moments.length,
      date: base.dateLabel,
      year: formatYearPlain(base.calendarYear),
      window: `${formatYearPlain(base.viewport.timeMin)}–${formatYearPlain(base.viewport.timeMax)}`,
    })
  }, [loading, error, moments.length, base, t.modals.chronicles])

  return useMemo(
    () => ({
      ...base,
      moments,
      loading,
      error,
      subhead,
    }),
    [base, moments, loading, error, subhead],
  )
}
