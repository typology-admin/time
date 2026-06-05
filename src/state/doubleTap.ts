export interface DoubleTapOptions {
  /** Max ms between taps. */
  intervalMs?: number
  /** Max px movement between taps. */
  slopPx?: number
}

export interface DoubleTapState {
  time: number
  x: number
  y: number
}

export interface MultiTapState extends DoubleTapState {
  count: number
}

export const EMPTY_MULTI_TAP: MultiTapState = { time: 0, x: 0, y: 0, count: 0 }

/**
 * Counts consecutive taps within interval/slop. First tap returns tapCount 1.
 */
export function registerMultiTap(
  state: MultiTapState | null,
  x: number,
  y: number,
  now = Date.now(),
  options: DoubleTapOptions = {},
): { tapCount: number; next: MultiTapState } {
  const intervalMs = options.intervalMs ?? 500
  const slopPx = options.slopPx ?? 32

  if (
    state &&
    state.time > 0 &&
    now - state.time < intervalMs &&
    Math.hypot(x - state.x, y - state.y) < slopPx
  ) {
    const count = state.count + 1
    return { tapCount: count, next: { time: now, x, y, count } }
  }

  return { tapCount: 1, next: { time: now, x, y, count: 1 } }
}

/**
 * Returns true when this tap completes a double-tap; resets after fire.
 */
export function registerDoubleTap(
  state: DoubleTapState | null,
  x: number,
  y: number,
  now = Date.now(),
  options: DoubleTapOptions = {},
): { fired: boolean; next: DoubleTapState } {
  const intervalMs = options.intervalMs ?? 500
  const slopPx = options.slopPx ?? 32

  if (
    state &&
    now - state.time < intervalMs &&
    Math.hypot(x - state.x, y - state.y) < slopPx
  ) {
    return { fired: true, next: { time: 0, x: 0, y: 0 } }
  }

  return { fired: false, next: { time: now, x, y } }
}
