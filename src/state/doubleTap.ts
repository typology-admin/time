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
