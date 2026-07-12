import type { ViewportBounds } from '../../data/types/timeline'
import { presentFractionalYear } from '../presentTime'
import { ZOOM_SNAPS } from './zoomSnaps'

/** Default zoom band: “Tens” — human-scale linear window anchored at present. */
export const DEFAULT_SNAP_INDEX = 4

const DESKTOP_SPAN_YEARS = ZOOM_SNAPS[DEFAULT_SNAP_INDEX]?.spanYears ?? 90
/** Slightly narrower default on phones/tablets. */
const MOBILE_SPAN_YEARS = 68

const MOBILE_MAX_WIDTH_PX = 768

export function isMobileViewport(width = typeof window !== 'undefined' ? window.innerWidth : 1024): boolean {
  return width <= MOBILE_MAX_WIDTH_PX
}

export function defaultSpanYears(width?: number): number {
  return isMobileViewport(width) ? MOBILE_SPAN_YEARS : DESKTOP_SPAN_YEARS
}

/** Opening view when URL has no hash: modern era, human-relevant span. */
export function defaultAppViewport(width?: number): { snapIndex: number; viewport: ViewportBounds } {
  const half = defaultSpanYears(width) / 2
  return {
    snapIndex: DEFAULT_SNAP_INDEX,
    viewport: {
      timeMin: presentFractionalYear() - half,
      timeMax: presentFractionalYear() + half,
    },
  }
}
