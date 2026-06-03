import type { TimelineNode } from '../../data/types/timeline'

export interface LaidOutNode {
  node: TimelineNode
  lane: number
  laneCount: number
}

/**
 * Greedy interval lane packing: overlapping time ranges get separate rows.
 */
export function assignLanes(nodes: TimelineNode[]): LaidOutNode[] {
  if (nodes.length === 0) return []

  const sorted = [...nodes].sort((a, b) => {
    if (a.time_start !== b.time_start) return a.time_start - b.time_start
    return a.time_end - b.time_end
  })

  const laneEnds: number[] = []
  const placed: { node: TimelineNode; lane: number }[] = []

  for (const node of sorted) {
    let lane = laneEnds.findIndex((end) => end <= node.time_start)
    if (lane === -1) {
      lane = laneEnds.length
      laneEnds.push(node.time_end)
    } else {
      laneEnds[lane] = node.time_end
    }
    placed.push({ node, lane })
  }

  const laneCount = laneEnds.length
  return placed.map(({ node, lane }) => ({ node, lane, laneCount }))
}
