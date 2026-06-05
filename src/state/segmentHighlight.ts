import { nodeIdsForTheme } from '../data/segmentThemes'
import { relatedNodeIdsFor } from '../data/segmentRelations'
import type { TimelineNode } from '../data/types/timeline'

export type SegmentEmphasis = 'none' | 'normal' | 'emphasized' | 'dimmed'

export interface SegmentHighlightState {
  emphasizedNodeIds: Set<string>
  dimUnmatched: boolean
}

export function buildSegmentHighlightState(
  nodes: TimelineNode[],
  options: {
    selectedNodeId: string | null
    expandedNodeId: string | null
    activeThemeId: string | null
  },
): SegmentHighlightState {
  const emphasized = new Set<string>()
  let dimUnmatched = false

  const addRelated = (anchorId: string | null) => {
    if (!anchorId) return
    const anchor = nodes.find((n) => n.id === anchorId) ?? null
    for (const id of relatedNodeIdsFor(anchor, nodes)) emphasized.add(id)
  }

  if (options.selectedNodeId) {
    emphasized.add(options.selectedNodeId)
    addRelated(options.selectedNodeId)
  }

  if (options.expandedNodeId) {
    emphasized.add(options.expandedNodeId)
    addRelated(options.expandedNodeId)
    for (const node of nodes) {
      if (node.metadata?.parentId === options.expandedNodeId) emphasized.add(node.id)
    }
  }

  if (options.activeThemeId) {
    dimUnmatched = true
    for (const id of nodeIdsForTheme(options.activeThemeId, nodes)) emphasized.add(id)
  }

  return { emphasizedNodeIds: emphasized, dimUnmatched }
}

export function emphasisForNode(
  nodeId: string,
  state: SegmentHighlightState,
): SegmentEmphasis {
  if (state.emphasizedNodeIds.has(nodeId)) return 'emphasized'
  if (state.dimUnmatched && state.emphasizedNodeIds.size > 0) return 'dimmed'
  return 'normal'
}
