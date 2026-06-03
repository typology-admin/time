import type { ViewportBounds } from '../data/types/timeline'
import { DEEP_TIME_MIN, PRESENT_YEAR } from './lod/zoomToLod'

export interface HashNavigation {
  level?: number
  viewport?: ViewportBounds
}

export function parseViewportHash(hash: string): HashNavigation | null {
  const raw = hash.replace(/^#/, '').trim()
  if (!raw) return null
  try {
    const params = new URLSearchParams(raw)
    const level = params.get('z')
    const min = params.get('min')
    const max = params.get('max')
    const out: HashNavigation = {}
    if (level != null) {
      const z = Number(level)
      if (Number.isFinite(z)) out.level = Math.min(1, Math.max(0, z))
    }
    if (min != null && max != null) {
      const timeMin = Number(min)
      const timeMax = Number(max)
      if (Number.isFinite(timeMin) && Number.isFinite(timeMax) && timeMax > timeMin) {
        out.viewport = { timeMin, timeMax }
      }
    }
    return Object.keys(out).length > 0 ? out : null
  } catch {
    return null
  }
}

export function serializeViewportHash(level: number, viewport: ViewportBounds): string {
  const params = new URLSearchParams()
  params.set('z', level.toFixed(3))
  params.set('min', String(Math.round(viewport.timeMin)))
  params.set('max', String(Math.round(viewport.timeMax)))
  return `#${params.toString()}`
}

export function clampViewport(viewport: ViewportBounds): ViewportBounds {
  let { timeMin, timeMax } = viewport
  if (timeMax <= timeMin) timeMax = timeMin + 1
  const maxSpan = PRESENT_YEAR - DEEP_TIME_MIN
  if (timeMax - timeMin > maxSpan) {
    timeMin = DEEP_TIME_MIN
    timeMax = PRESENT_YEAR
  }
  return { timeMin, timeMax }
}
