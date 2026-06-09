import type { LodTier, TimelineNode } from '../../data/types/timeline'
import {
  expandedGroupBottom,
  shiftRowsForSegmentAxis,
  SEGMENT_AXIS_GAP,
  SEGMENT_AXIS_HEIGHT,
} from '../../state/segmentAgeAxis'
import type { SegmentDetailEvent } from '../../data/segmentDetails'
import { detailNodesForParent } from '../../data/segmentDetails'
import {
  buildSegmentHighlightState,
  emphasisForNode,
  type SegmentEmphasis,
} from '../../state/segmentHighlight'
import { DISPLAY_TIERS_TOP_TO_BOTTOM } from '../../state/lod/displayTiers'
import type { TierExpansionMode } from '../../state/tierExpansion'

/** @deprecated Use tierLabelWidth() from state/tierSidebar — width is passed into layout consumers. */
export const TIER_LABEL_WIDTH = 172
export const ANNOTATION_GUTTER = 200
export const AXIS_HEIGHT = 28
export const BAR_HEIGHT = 16
export const SUB_BAR_HEIGHT = 11
export const LANE_GAP = 3
export const LANE_PAD_TOP = 4
export const TIER_BAND_GAP = 3
export const COLLAPSED_BAND_HEIGHT = 16

export interface TierBandLayout {
  tier: LodTier
  tierBandIndex: number
  yTop: number
  height: number
  laneCount: number
  expansion: TierExpansionMode
}

export interface LaidOutNode {
  node: TimelineNode
  y: number
  barHeight: number
  tier: LodTier
  tierLane: number
  tierBandIndex: number
  isDetail?: boolean
  isCollection?: boolean
  isSelected?: boolean
  isExpandedParent?: boolean
  emphasis?: SegmentEmphasis
}

export interface TimelineLayoutOptions {
  expandedNodeId?: string | null
  selectedNodeId?: string | null
  expandedDetails?: SegmentDetailEvent[]
  activeThemeId?: string | null
  collectionSourceId?: string | null
  themeAnchorIds?: readonly string[]
  allLayoutNodes?: TimelineNode[]
}

/**
 * Greedy interval packing into parallel sub-rows within one LOD band.
 * Younger (more recent) intervals are placed in higher sub-rows (lower tierLane index).
 */
export function packTierLanes(nodes: TimelineNode[]): { node: TimelineNode; tierLane: number }[] {
  const sorted = [...nodes].sort((a, b) => {
    if (b.time_start !== a.time_start) return b.time_start - a.time_start
    return b.time_end - a.time_end
  })

  const laneEnds: number[] = []
  const placed: { node: TimelineNode; tierLane: number }[] = []

  for (const node of sorted) {
    let tierLane = laneEnds.findIndex((end) => end <= node.time_start)
    if (tierLane === -1) {
      tierLane = laneEnds.length
      laneEnds.push(node.time_end)
    } else {
      laneEnds[tierLane] = node.time_end
    }
    placed.push({ node, tierLane })
  }

  return placed
}

function maxLaneIndex(placed: { tierLane: number }[]): number {
  if (placed.length === 0) return 0
  return placed.reduce((max, p) => Math.max(max, p.tierLane + 1), 0)
}

function splitTierNodes(tierNodes: TimelineNode[]): {
  mainNodes: TimelineNode[]
  detailNodes: TimelineNode[]
} {
  const mainNodes: TimelineNode[] = []
  const detailNodes: TimelineNode[] = []
  for (const node of tierNodes) {
    if (node.metadata?.isDetail === true) detailNodes.push(node)
    else mainNodes.push(node)
  }
  return { mainNodes, detailNodes }
}

function outerGroupId(node: TimelineNode): string {
  const id = node.metadata?.collectionOuterGroupId
  if (typeof id === 'string' && id.length > 0) return id
  return '__ungrouped__'
}

/** Pack collection overlay nodes in outer-group blocks separated by lane gaps. */
function packTierWithCollectionGroups(
  mainNodes: TimelineNode[],
): { node: TimelineNode; tierLane: number }[] {
  const regular: TimelineNode[] = []
  const collection: TimelineNode[] = []
  for (const n of mainNodes) {
    if (n.metadata?.isCollectionExpand === true) collection.push(n)
    else regular.push(n)
  }
  if (!collection.length) return packTierLanes(mainNodes)

  const regularPacked = packTierLanes(regular)
  let laneOffset = maxLaneIndex(regularPacked)
  const collectionPlaced: { node: TimelineNode; tierLane: number }[] = []

  const byOuter = new Map<string, TimelineNode[]>()
  for (const n of collection) {
    const key = outerGroupId(n)
    const list = byOuter.get(key) ?? []
    list.push(n)
    byOuter.set(key, list)
  }

  const sortedGroups = [...byOuter.entries()].sort(([a], [b]) => a.localeCompare(b))

  for (const [, groupNodes] of sortedGroups) {
    if (laneOffset > 0) laneOffset += 1
    const groupPacked = packTierLanes(groupNodes)
    for (const entry of groupPacked) {
      collectionPlaced.push({ node: entry.node, tierLane: laneOffset + entry.tierLane })
    }
    laneOffset += maxLaneIndex(groupPacked)
  }

  return [...regularPacked, ...collectionPlaced]
}

/**
 * Pack main segments, then insert detail sub-rows directly under the expanded parent.
 * Other main rows at or below that slot shift down to make room.
 */
function packTierWithDetailsBelowParent(
  mainNodes: TimelineNode[],
  detailNodes: TimelineNode[],
  expandedNodeId: string | null,
): { node: TimelineNode; tierLane: number }[] {
  const mainPacked = packTierWithCollectionGroups(mainNodes)
  if (!expandedNodeId || detailNodes.length === 0) return mainPacked

  const parent = mainPacked.find((p) => p.node.id === expandedNodeId)
  if (!parent) return mainPacked

  const detailPacked = packTierLanes(detailNodes)
  const detailLaneCount = maxLaneIndex(detailPacked)
  const insertAt = parent.tierLane + 1

  const bumpedMain = mainPacked.map((entry) => {
    if (entry.node.id === expandedNodeId) return entry
    if (entry.tierLane >= insertAt) {
      return { ...entry, tierLane: entry.tierLane + detailLaneCount }
    }
    return entry
  })

  const detailPlaced = detailPacked.map((entry) => ({
    node: entry.node,
    tierLane: insertAt + entry.tierLane,
  }))

  return [...bumpedMain, ...detailPlaced]
}

function computeTierLaneCount(
  tierNodes: TimelineNode[],
  mode: TierExpansionMode,
  expandedNodeId: string | null,
): number {
  if (mode === 'collapsed' || tierNodes.length === 0) return 0
  const { mainNodes, detailNodes } = splitTierNodes(tierNodes)
  if (mainNodes.length === 0) return 0
  const packed = packTierWithDetailsBelowParent(mainNodes, detailNodes, expandedNodeId)
  return maxLaneIndex(packed)
}

function naturalBandHeight(laneCount: number, mode: TierExpansionMode): number {
  if (mode === 'collapsed') return COLLAPSED_BAND_HEIGHT
  if (laneCount === 0) return COLLAPSED_BAND_HEIGHT
  return LANE_PAD_TOP + laneCount * (BAR_HEIGHT + LANE_GAP) - LANE_GAP + 4
}

function placeNodesInBand(
  band: TierBandLayout,
  tierNodes: TimelineNode[],
  layoutOptions: TimelineLayoutOptions,
): LaidOutNode[] {
  if (band.expansion === 'collapsed' || tierNodes.length === 0) return []

  const { expandedNodeId = null, selectedNodeId = null, activeThemeId = null, collectionSourceId = null, themeAnchorIds = [], allLayoutNodes } =
    layoutOptions
  const highlightState = buildSegmentHighlightState(allLayoutNodes ?? tierNodes, {
    selectedNodeId,
    expandedNodeId,
    activeThemeId: activeThemeId ?? null,
    collectionSourceId,
    themeAnchorIds,
  })
  const { mainNodes, detailNodes } = splitTierNodes(tierNodes)
  const packed = packTierWithDetailsBelowParent(mainNodes, detailNodes, expandedNodeId)
  const innerTop = band.yTop + LANE_PAD_TOP
  const laneStride = BAR_HEIGHT + LANE_GAP

  return packed.map(({ node, tierLane }) => {
    const isDetail = node.metadata?.isDetail === true
    const isCollection = node.metadata?.isCollectionExpand === true
    const barHeight = isDetail ? SUB_BAR_HEIGHT : BAR_HEIGHT
    const yBase = innerTop + tierLane * laneStride
    const y = isDetail ? yBase + (BAR_HEIGHT - SUB_BAR_HEIGHT) / 2 : yBase

    return {
      node,
      y,
      barHeight,
      tier: band.tier,
      tierLane,
      tierBandIndex: band.tierBandIndex,
      isDetail,
      isCollection,
      isSelected: node.id === selectedNodeId,
      isExpandedParent: node.id === expandedNodeId && !isDetail,
      emphasis: emphasisForNode(node.id, highlightState),
    }
  })
}

export interface TimelineLayout {
  bands: TierBandLayout[]
  rows: LaidOutNode[]
  plotHeight: number
}

function nodesForLayout(
  nodes: TimelineNode[],
  expandedNodeId: string | null,
  expandedDetails: SegmentDetailEvent[],
): TimelineNode[] {
  if (!expandedNodeId || expandedDetails.length === 0) return nodes
  const parent = nodes.find((n) => n.id === expandedNodeId)
  if (!parent) return nodes
  return [...nodes, ...detailNodesForParent(parent, expandedDetails)]
}

/** Natural band heights — content may exceed viewport and scroll vertically. */
export function layoutTimeline(
  nodes: TimelineNode[],
  expansion: Record<LodTier, TierExpansionMode>,
  layoutOptions: TimelineLayoutOptions = {},
  displayTiers: readonly LodTier[] = DISPLAY_TIERS_TOP_TO_BOTTOM,
): TimelineLayout {
  const expandedNodeId = layoutOptions.expandedNodeId ?? null
  const expandedDetails = layoutOptions.expandedDetails ?? []
  const layoutNodes = nodesForLayout(nodes, expandedNodeId, expandedDetails)
  const layoutOptionsWithNodes: TimelineLayoutOptions = {
    ...layoutOptions,
    allLayoutNodes: layoutNodes,
  }

  const byTier = new Map<LodTier, TimelineNode[]>()
  for (const node of layoutNodes) {
    const list = byTier.get(node.lod_tier) ?? []
    list.push(node)
    byTier.set(node.lod_tier, list)
  }

  const bands: TierBandLayout[] = []
  let yTop = 0
  let tierBandIndex = 0

  for (const tier of displayTiers) {
    const mode = expansion[tier] ?? 'compact'
    const tierNodes = byTier.get(tier) ?? []
    const laneCount = computeTierLaneCount(tierNodes, mode, expandedNodeId)
    const height = naturalBandHeight(laneCount, mode)

    bands.push({
      tier,
      tierBandIndex,
      yTop,
      height,
      laneCount,
      expansion: mode,
    })

    yTop += height + TIER_BAND_GAP
    tierBandIndex += 1
  }

  const plotHeight = Math.max(
    bands.length ? bands[bands.length - 1].yTop + bands[bands.length - 1].height : 0,
    COLLAPSED_BAND_HEIGHT,
  )

  const rows: LaidOutNode[] = []
  for (const band of bands) {
    rows.push(...placeNodesInBand(band, byTier.get(band.tier) ?? [], layoutOptionsWithNodes))
  }

  const expanded = layoutOptions.expandedNodeId ?? null
  shiftRowsForSegmentAxis(rows, expanded)

  let totalHeight = plotHeight
  for (const row of rows) {
    totalHeight = Math.max(totalHeight, row.y + row.barHeight)
  }
  if (expanded) {
    const group = expandedGroupBottom(rows, expanded)
    if (group) {
      totalHeight = Math.max(
        totalHeight,
        group.bottom + SEGMENT_AXIS_GAP + SEGMENT_AXIS_HEIGHT + 6,
      )
    }
  }

  return { bands, rows, plotHeight: totalHeight }
}

/** @deprecated Use computeTierLaneCount via layoutTimeline; kept for tests if any. */
export function tierLaneCount(tierNodes: TimelineNode[], mode: TierExpansionMode): number {
  return computeTierLaneCount(tierNodes, mode, null)
}
