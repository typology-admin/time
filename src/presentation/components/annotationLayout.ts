const GAP = 6
/** Cap upward shift so labels stay near their bar. */
const MAX_STACK_UP_PX = 120
const DEFAULT_EXTERNAL_W = 120
const DEFAULT_EXTERNAL_H = 38

interface Box {
  l: number
  t: number
  r: number
  b: number
}

function overlaps(a: Box, b: Box): boolean {
  return a.l < b.r - GAP && a.r > b.l + GAP && a.t < b.b - GAP && a.b > b.t + GAP
}

export interface StackableExternalLabel {
  key: string
  left: number
  top: number
  width?: number
  height?: number
}

/** Rough footprint for collision resolution (title + stacked date line). */
export function estimateExternalLabelSize(
  short: string,
  span: string,
): { width: number; height: number } {
  const width = Math.min(
    320,
    Math.max(72, Math.max(short.length * 6.2, span.length * 5.4) + 28),
  )
  return { width, height: DEFAULT_EXTERNAL_H }
}

function labelBox(item: StackableExternalLabel, dy: number): Box {
  const w = item.width ?? DEFAULT_EXTERNAL_W
  const h = item.height ?? DEFAULT_EXTERNAL_H
  const centerY = item.top + dy
  return {
    l: item.left,
    t: centerY - h / 2,
    r: item.left + w,
    b: centerY + h / 2,
  }
}

/**
 * Shift external (narrow-segment) labels upward when their boxes collide.
 * Uses measured width when provided so long names (e.g. collection rows) stack correctly.
 */
export function stackExternalLabelOffsets(items: StackableExternalLabel[]): Map<string, number> {
  const offsets = new Map<string, number>()
  const placed: Box[] = []
  const sorted = [...items].sort((a, b) => a.top - b.top || a.left - b.left)

  for (const item of sorted) {
    const step = (item.height ?? DEFAULT_EXTERNAL_H) + GAP
    let dy = 0

    for (let guard = 0; guard < 16; guard++) {
      if (dy < -MAX_STACK_UP_PX) {
        dy = -MAX_STACK_UP_PX
        break
      }

      const box = labelBox(item, dy)
      const hit = placed.some((p) => overlaps(p, box))
      if (!hit) {
        placed.push(box)
        offsets.set(item.key, dy)
        break
      }
      dy -= step
    }

    if (!offsets.has(item.key)) {
      placed.push(labelBox(item, dy))
      offsets.set(item.key, dy)
    }
  }

  return offsets
}
