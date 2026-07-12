import { useEffect, useState } from 'react'
import type { TimelineNode, ViewportBounds } from '../../data/types/timeline'
import { fetchGdeltNewsNodes } from '../../data/fetchGdeltNews'
import { defaultWeatherCoordinates, fetchWeatherPulseNodes } from '../../data/fetchWeatherPulse'
import { isSubYearSnap } from '../lod/zoomSnaps'

interface SubYearPulseState {
  newsNodes: TimelineNode[]
  weatherNodes: TimelineNode[]
  loading: boolean
}

function useGeolocationCoords(enabled: boolean): { latitude: number; longitude: number } | null {
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null)

  useEffect(() => {
    if (!enabled) {
      setCoords(null)
      return
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setCoords(defaultWeatherCoordinates())
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => setCoords(defaultWeatherCoordinates()),
      { maximumAge: 600_000, timeout: 4000 },
    )
  }, [enabled])

  return coords
}

export function useSubYearPulse(
  viewport: ViewportBounds,
  snapIndex: number,
  locale: string,
): SubYearPulseState {
  const [state, setState] = useState<SubYearPulseState>({
    newsNodes: [],
    weatherNodes: [],
    loading: false,
  })
  const enabled = isSubYearSnap(snapIndex)
  const viewportKey = `${viewport.timeMin.toFixed(6)}:${viewport.timeMax.toFixed(6)}`
  const coords = useGeolocationCoords(enabled)

  useEffect(() => {
    if (!enabled) {
      setState({ newsNodes: [], weatherNodes: [], loading: false })
      return
    }

    let cancelled = false
    setState((s) => ({ ...s, loading: true }))

    void fetchGdeltNewsNodes(viewport, locale)
      .then((newsNodes) => {
        if (cancelled) return
        setState((s) => ({ ...s, newsNodes, loading: false }))
      })
      .catch(() => {
        if (!cancelled) setState((s) => ({ ...s, newsNodes: [], loading: false }))
      })

    return () => {
      cancelled = true
    }
  }, [enabled, viewportKey, locale, viewport])

  useEffect(() => {
    if (!enabled || !coords) {
      if (!enabled) setState((s) => ({ ...s, weatherNodes: [] }))
      return
    }

    let cancelled = false
    setState((s) => ({ ...s, loading: true }))

    void fetchWeatherPulseNodes(viewport, coords)
      .then((weatherNodes) => {
        if (!cancelled) setState((s) => ({ ...s, weatherNodes, loading: false }))
      })
      .catch(() => {
        if (!cancelled) setState((s) => ({ ...s, weatherNodes: [], loading: false }))
      })

    return () => {
      cancelled = true
    }
  }, [enabled, viewportKey, coords, viewport])

  return state
}
