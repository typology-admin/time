/** Estimate external label footprint for overlap resolution (px). */
const EXTERNAL_W = 120
const EXTERNAL_H = 40
const GAP = 6
/** Only stack labels on segments in the same vertical lane. */
const ROW_BAND = 28
/** Cap upward shift so labels stay near their bar. */
const MAX_STACK_UP_PX = 88

interface Box {
  l: number
  t: number
  r: number
  b: number
  anchorTop: number
}

function overlaps(a: Box, b: Box): boolean {
  return a.l < b.r - GAP && a.r > b.l + GAP && a.t < b.b - GAP && a.b > b.t + GAP
}

export interface StackableExternalLabel {
  key: string
  left: number
  top: number
}

/**
 * Shift external (narrow-segment) labels upward when they collide on the same row band.
 */
export function stackExternalLabelOffsets(items: StackableExternalLabel[]): Map<string, number> {
  const offsets = new Map<string, number>()
  const placed: Box[] = []
  const sorted = [...items].sort((a, b) => a.top - b.top || a.left - b.left)

  for (const item of sorted) {
    let dy = 0

    for (let guard = 0; guard < 14; guard++) {
      if (dy < -MAX_STACK_UP_PX) {
        dy = -MAX_STACK_UP_PX
      }

      const centerY = item.top + dy
      const box: Box = {
        l: item.left,
        t: centerY - EXTERNAL_H / 2,
        r: item.left + EXTERNAL_W,
        b: centerY + EXTERNAL_H / 2,
        anchorTop: item.top,
      }
      const hit = placed.some(
        (p) => Math.abs(p.anchorTop - item.top) <= ROW_BAND && overlaps(p, box),
      )
      if (!hit) {
        placed.push(box)
        offsets.set(item.key, dy)
        break
      }
      dy -= EXTERNAL_H + GAP
    }
  }

  return offsets
}
