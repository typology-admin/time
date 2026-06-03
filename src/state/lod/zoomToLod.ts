import type { LodTier, TimeScaleMode, ViewportBounds } from '../../data/types/timeline'
import { LOD_TIERS } from './tiers'

/** Deep-time span (years): Big Bang → present, on astronomical year axis. */
export const DEEP_TIME_MIN = -13_800_000_000
export const HUMAN_TIME_MIN = -10_000
export const PRESENT_YEAR = 2026

const LOG_THRESHOLD = 0.35
const FULL_DEEP_VIEW_MAX_LEVEL = 0.28

/**
 * Maps normalized zoom [0,1] to active LOD tier(s).
 * Zoomed out: cumulative tiers (coarse + finer in view). Zoomed in: single finest tier.
 */
export function zoomLevelToLodTiers(level: number): LodTier[] {
  const clamped = Math.min(1, Math.max(0, level))
  const index = Math.min(
    LOD_TIERS.length - 1,
    Math.floor(clamped * LOD_TIERS.length),
  )
  if (clamped < LOG_THRESHOLD) {
    return LOD_TIERS.slice(0, index + 1)
  }
  return [LOD_TIERS[index]]
}

export function zoomLevelToScaleMode(level: number): TimeScaleMode {
  return level < LOG_THRESHOLD ? 'log' : 'linear'
}

/**
 * Viewport in years. Deep-time band uses full axis when zoomed out so seed/RPC overlap works.
 */
export function zoomLevelToViewport(level: number): ViewportBounds {
  const t = Math.min(1, Math.max(0, level))

  if (level < FULL_DEEP_VIEW_MAX_LEVEL) {
    return { timeMin: DEEP_TIME_MIN, timeMax: PRESENT_YEAR }
  }

  if (level < LOG_THRESHOLD) {
    const u = (t - FULL_DEEP_VIEW_MAX_LEVEL) / (LOG_THRESHOLD - FULL_DEEP_VIEW_MAX_LEVEL)
    const span = PRESENT_YEAR - DEEP_TIME_MIN
    const timeMin = DEEP_TIME_MIN + span * u ** 2.2
    return { timeMin, timeMax: PRESENT_YEAR }
  }

  const u = (t - LOG_THRESHOLD) / (1 - LOG_THRESHOLD)
  const span = PRESENT_YEAR - HUMAN_TIME_MIN
  const timeMin = HUMAN_TIME_MIN + span * (1 - u ** 1.5)
  return { timeMin, timeMax: PRESENT_YEAR }
}

export function buildZoomState(level: number) {
  return {
    level,
    scaleMode: zoomLevelToScaleMode(level),
    viewport: zoomLevelToViewport(level),
    activeLodTiers: zoomLevelToLodTiers(level),
  }
}
