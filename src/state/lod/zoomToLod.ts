import type { LodTier, TimeScaleMode, ViewportBounds } from '../../data/types/timeline'
import { LOD_TIERS } from './tiers'

/** Deep-time span (years): Big Bang → present, on astronomical year axis. */
export const DEEP_TIME_MIN = -13_800_000_000
export const HUMAN_TIME_MIN = -10_000
export const PRESENT_YEAR = 2026

const LOG_THRESHOLD = 0.35

/**
 * Maps normalized zoom [0,1] to active LOD tier(s).
 * Coarser tiers drop off as the user zooms in; only one tier at extremes.
 */
export function zoomLevelToLodTiers(level: number): LodTier[] {
  const clamped = Math.min(1, Math.max(0, level))
  const index = Math.min(
    LOD_TIERS.length - 1,
    Math.floor(clamped * LOD_TIERS.length),
  )
  return [LOD_TIERS[index]]
}

export function zoomLevelToScaleMode(level: number): TimeScaleMode {
  return level < LOG_THRESHOLD ? 'log' : 'linear'
}

/** Viewport width in years from zoom level (demo mapping; replaced by pan/zoom engine). */
export function zoomLevelToViewport(level: number): ViewportBounds {
  const t = Math.min(1, Math.max(0, level))
  const logSpan = DEEP_TIME_MIN + (PRESENT_YEAR - DEEP_TIME_MIN) * (1 - t ** 2.2)
  const linearSpan = HUMAN_TIME_MIN + (PRESENT_YEAR - HUMAN_TIME_MIN) * (1 - t ** 1.5)
  const timeMin = level < LOG_THRESHOLD ? logSpan : linearSpan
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
