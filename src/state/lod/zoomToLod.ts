import type { LodTier, TimeScaleMode, ViewportBounds } from '../../data/types/timeline'
import { LOD_TIERS } from './tiers'

/** Deep-time span (years): Big Bang → present, on astronomical year axis. */
export const DEEP_TIME_MIN = -13_800_000_000
export const HUMAN_TIME_MIN = -10_000
export const PRESENT_YEAR = 2026

const LOG_THRESHOLD = 0.35
const FULL_DEEP_VIEW_MAX_LEVEL = 0.28

/** Narrowest window at slider max (human lifetime scale). */
const MIN_VISIBLE_SPAN_YEARS = 40

/**
 * Maps normalized zoom [0,1] to active LOD tier(s).
 * Zoomed out: cumulative tiers (coarser + finer in view). Zoomed in: single finest tier.
 */
export function zoomLevelToLodTiers(level: number): LodTier[] {
  const clamped = Math.min(1, Math.max(0, level))
  const index = Math.min(
    LOD_TIERS.length - 1,
    Math.floor(clamped * LOD_TIERS.length),
  )
  // Cumulative tiers at every zoom: overlapping eras/people can use parallel lanes.
  return LOD_TIERS.slice(0, index + 1)
}

export function zoomLevelToScaleMode(level: number): TimeScaleMode {
  return level < LOG_THRESHOLD ? 'log' : 'linear'
}

/**
 * Viewport in years. Higher zoom level = narrower visible span (events draw larger).
 * Slider left = zoomed out (cosmic), slider right = zoomed in (lifetimes).
 */
export function zoomLevelToViewport(level: number): ViewportBounds {
  const t = Math.min(1, Math.max(0, level))

  if (t <= FULL_DEEP_VIEW_MAX_LEVEL) {
    return { timeMin: DEEP_TIME_MIN, timeMax: PRESENT_YEAR }
  }

  const maxSpan = PRESENT_YEAR - DEEP_TIME_MIN
  const u = (t - FULL_DEEP_VIEW_MAX_LEVEL) / (1 - FULL_DEEP_VIEW_MAX_LEVEL)
  const logMax = Math.log10(maxSpan)
  const logMin = Math.log10(MIN_VISIBLE_SPAN_YEARS)
  const visibleSpan = 10 ** (logMax + (logMin - logMax) * u ** 1.15)
  const timeMin = PRESENT_YEAR - visibleSpan

  return {
    timeMin: Math.max(DEEP_TIME_MIN, timeMin),
    timeMax: PRESENT_YEAR,
  }
}

export function buildZoomState(level: number) {
  return {
    level,
    scaleMode: zoomLevelToScaleMode(level),
    viewport: zoomLevelToViewport(level),
    activeLodTiers: zoomLevelToLodTiers(level),
  }
}
