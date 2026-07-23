const GAP = 6
/** Cap upward shift so labels stay near their bar. */
const MAX_STACK_UP_PX = 120
const DEFAULT_EXTERNAL_W = 120
const DEFAULT_EXTERNAL_H = 38
/** Expanded detail annotations (title + year) are taller than collapsed externals. */
const DETAIL_LABEL_H = 52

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

export interface StackableDetailLabel extends StackableExternalLabel {
  /** Event start year — newer events stack above older ones. */
  timeStart: number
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

/** Footprint for always-expanded detail annotations beside sub-bars. */
export function estimateDetailLabelSize(short: string, span: string): { width: number; height: number } {
  const width = Math.min(
    340,
    Math.max(96, Math.max(short.length * 6.8, span.length * 5.4) + 36),
  )
  return { width, height: DETAIL_LABEL_H }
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

function rangesOverlap(aL: number, aR: number, bL: number, bR: number, pad = 12): boolean {
  return aL < bR + pad && aR > bL - pad
}

/**
 * Pack overlapping detail annotations into vertical stacks (latest on top).
 * Labels that don’t collide horizontally keep their natural bar-aligned top.
 */
export function stackDetailAnnotationOffsets(
  items: StackableDetailLabel[],
): Map<string, number> {
  const offsets = new Map<string, number>()
  if (items.length === 0) return offsets

  const n = items.length
  const parent = Array.from({ length: n }, (_, i) => i)
  const find = (i: number): number => {
    if (parent[i] !== i) parent[i] = find(parent[i])
    return parent[i]
  }
  const union = (a: number, b: number) => {
    const ra = find(a)
    const rb = find(b)
    if (ra !== rb) parent[rb] = ra
  }

  for (let i = 0; i < n; i++) {
    const aW = items[i].width ?? DEFAULT_EXTERNAL_W
    for (let j = i + 1; j < n; j++) {
      const bW = items[j].width ?? DEFAULT_EXTERNAL_W
      if (
        rangesOverlap(
          items[i].left,
          items[i].left + aW,
          items[j].left,
          items[j].left + bW,
        )
      ) {
        union(i, j)
      }
    }
  }

  const clusters = new Map<number, number[]>()
  for (let i = 0; i < n; i++) {
    const root = find(i)
    const list = clusters.get(root) ?? []
    list.push(i)
    clusters.set(root, list)
  }

  for (const indices of clusters.values()) {
    const cluster = indices.map((i) => items[i])
    // Latest first → highest on screen.
    cluster.sort((a, b) => b.timeStart - a.timeStart || a.key.localeCompare(b.key))

    const anchorTop = cluster.reduce((s, it) => s + it.top, 0) / cluster.length
    const totalH =
      cluster.reduce((s, it) => s + (it.height ?? DETAIL_LABEL_H), 0) +
      GAP * Math.max(0, cluster.length - 1)
    let centerY = anchorTop - totalH / 2 + (cluster[0].height ?? DETAIL_LABEL_H) / 2

    for (const item of cluster) {
      const h = item.height ?? DETAIL_LABEL_H
      offsets.set(item.key, centerY - item.top)
      centerY += h + GAP
    }
  }

  return offsets
}
