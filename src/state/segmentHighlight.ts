import { nodeIdsForTheme } from '../data/segmentThemes'
import { relatedNodeIdsFor } from '../data/segmentRelations'
import type { TimelineNode } from '../data/types/timeline'

export type SegmentEmphasis = 'none' | 'normal' | 'emphasized' | 'dimmed'

export interface SegmentHighlightState {
  emphasizedNodeIds: Set<string>
  dimUnmatched: boolean
}

function normalizeQid(id: string | null | undefined): string | null {
  const match = id?.match(/^(Q\d+)/i)
  return match ? match[1].toUpperCase() : null
}

/** Match main timeline segments whose Wikidata id appears on detail chips of an expanded segment. */
function wikidataCrossRefNodeIds(anchorId: string, nodes: TimelineNode[]): Set<string> {
  const relatedQids = new Set<string>()
  for (const node of nodes) {
    if (node.metadata?.parentId !== anchorId) continue
    const qid = normalizeQid(node.wikidata_id)
    if (qid) relatedQids.add(qid)
  }
  if (relatedQids.size === 0) return new Set()

  const out = new Set<string>()
  for (const node of nodes) {
    if (node.metadata?.isDetail === true || node.metadata?.isCollectionExpand === true) continue
    const qid = normalizeQid(node.wikidata_id)
    if (qid && relatedQids.has(qid)) out.add(node.id)
  }
  return out
}

export function buildSegmentHighlightState(
  nodes: TimelineNode[],
  options: {
    selectedNodeId: string | null
    expandedNodeId: string | null
    activeThemeId: string | null
    collectionSourceId?: string | null
    themeAnchorIds?: readonly string[]
  },
): SegmentHighlightState {
  const emphasized = new Set<string>()
  let dimUnmatched = false
  const themeAnchors = new Set(options.themeAnchorIds ?? [])

  const addRelated = (anchorId: string | null) => {
    if (!anchorId) return
    const anchor = nodes.find((n) => n.id === anchorId) ?? null
    for (const id of relatedNodeIdsFor(anchor, nodes)) emphasized.add(id)
  }

  if (options.collectionSourceId) {
    dimUnmatched = true
    emphasized.add(options.collectionSourceId)
    for (const node of nodes) {
      if (node.metadata?.expansionSourceId === options.collectionSourceId) emphasized.add(node.id)
    }
    addRelated(options.collectionSourceId)
  }

  if (options.selectedNodeId) {
    emphasized.add(options.selectedNodeId)
    addRelated(options.selectedNodeId)
  }

  if (options.expandedNodeId) {
    emphasized.add(options.expandedNodeId)
    addRelated(options.expandedNodeId)
    for (const node of nodes) {
      if (
        node.metadata?.parentId === options.expandedNodeId ||
        node.metadata?.expansionSourceId === options.expandedNodeId
      ) {
        emphasized.add(node.id)
      }
    }
    for (const id of wikidataCrossRefNodeIds(options.expandedNodeId, nodes)) emphasized.add(id)
  }

  if (options.activeThemeId) {
    dimUnmatched = true
    for (const id of nodeIdsForTheme(options.activeThemeId, nodes)) emphasized.add(id)
    for (const anchorId of themeAnchors) {
      emphasized.add(anchorId)
      addRelated(anchorId)
    }
    for (const node of nodes) {
      const sourceId = node.metadata?.expansionSourceId
      if (typeof sourceId === 'string' && themeAnchors.has(sourceId)) {
        emphasized.add(node.id)
      }
    }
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
