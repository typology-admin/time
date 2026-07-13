import type { PersonalSegment } from '../data/types/personalSegment'
import type { ViewportBounds } from '../data/types/timeline'
import { DEEP_TIME_MIN } from './lod/zoomToLod'
import { presentCalendarYear, presentFractionalYear } from './presentTime'

export interface HashNavigation {
  level?: number
  viewport?: ViewportBounds
}

export interface AppHashState extends HashNavigation {
  timeframe?: PersonalSegment | null
  story?: {
    primaryId: string
    companionId: string
    open: boolean
  } | null
  chronicle?: {
    yearsAgo: 1 | 10 | 100
    open: boolean
    momentId?: string | null
  } | null
}

function parseTimeframeParam(tf: string | null, tfl: string | null, tfv: string | null): PersonalSegment | null {
  if (!tf) return null
  const [a, b] = tf.split(',').map((s) => Number(s.trim()))
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) return null
  const birthYear = Math.round(a)
  const endYear = Math.round(b)
  if (birthYear < DEEP_TIME_MIN || endYear > presentCalendarYear() + 120) return null
  const label = tfl?.trim().slice(0, 48) || undefined
  const enabled = tfv !== '0'
  return { birthYear, endYear, label, enabled }
}

export function parseAppHash(hash: string): AppHashState {
  const raw = hash.replace(/^#/, '').trim()
  if (!raw) return {}
  try {
    const params = new URLSearchParams(raw)
    const level = params.get('z')
    const min = params.get('min')
    const max = params.get('max')
    const out: AppHashState = {}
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
    if (params.has('tf')) {
      out.timeframe = parseTimeframeParam(params.get('tf'), params.get('tfl'), params.get('tfv'))
    }
    const primaryId = params.get('sp')?.trim()
    const companionId = params.get('sc')?.trim()
    if (primaryId && companionId) {
      out.story = {
        primaryId,
        companionId,
        open: params.get('so') !== '0',
      }
    }
    const ch = params.get('ch')
    if (ch === '1' || ch === '10' || ch === '100') {
      const momentId = params.get('cid')?.trim() || null
      out.chronicle = {
        yearsAgo: Number(ch) as 1 | 10 | 100,
        open: params.get('cho') !== '0',
        momentId,
      }
    }
    return Object.keys(out).length > 0 ? out : {}
  } catch {
    return {}
  }
}

export function parseViewportHash(hash: string): HashNavigation | null {
  const app = parseAppHash(hash)
  if (!app.level && !app.viewport) return null
  return { level: app.level, viewport: app.viewport }
}

export function serializeAppHash(
  level: number,
  viewport: ViewportBounds,
  timeframe: PersonalSegment | null,
  story?: { primaryId: string; companionId: string; open?: boolean } | null,
  chronicle?: { yearsAgo: 1 | 10 | 100; open?: boolean; momentId?: string | null } | null,
): string {
  const params = new URLSearchParams()
  params.set('z', level.toFixed(3))
  params.set('min', viewport.timeMin.toFixed(6))
  params.set('max', viewport.timeMax.toFixed(6))
  if (timeframe) {
    params.set('tf', `${Math.round(timeframe.birthYear)},${Math.round(timeframe.endYear)}`)
    if (timeframe.label) params.set('tfl', timeframe.label)
    if (timeframe.enabled === false) params.set('tfv', '0')
  }
  if (story?.primaryId && story?.companionId) {
    params.set('sp', story.primaryId)
    params.set('sc', story.companionId)
    if (story.open === false) params.set('so', '0')
  }
  if (chronicle?.yearsAgo) {
    params.set('ch', String(chronicle.yearsAgo))
    if (chronicle.open === false) params.set('cho', '0')
    if (chronicle.momentId) params.set('cid', chronicle.momentId)
  }
  return `#${params.toString()}`
}

/** @deprecated Use serializeAppHash */
export function serializeViewportHash(level: number, viewport: ViewportBounds): string {
  return serializeAppHash(level, viewport, null)
}

export function buildAppShareUrl(
  level: number,
  viewport: ViewportBounds,
  timeframe: PersonalSegment | null,
  story?: { primaryId: string; companionId: string; open?: boolean } | null,
  chronicle?: { yearsAgo: 1 | 10 | 100; open?: boolean; momentId?: string | null } | null,
): string {
  const base =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : ''
  return `${base}${serializeAppHash(level, viewport, timeframe, story, chronicle)}`
}

export function clampViewport(viewport: ViewportBounds): ViewportBounds {
  let { timeMin, timeMax } = viewport
  if (timeMax <= timeMin) timeMax = timeMin + 1
  const maxSpan = presentFractionalYear() - DEEP_TIME_MIN
  if (timeMax - timeMin > maxSpan) {
    timeMin = DEEP_TIME_MIN
    timeMax = presentFractionalYear()
  }
  return { timeMin, timeMax }
}
