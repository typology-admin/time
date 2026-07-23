import type { LodTier, TimelineNode, ViewportBounds } from '../../data/types/timeline'
import {
  expandedGroupBottom,
  shiftRowsForSegmentAxis,
  shiftRowsForHighlightReveal,
  SEGMENT_AXIS_GAP,
  SEGMENT_AXIS_HEIGHT,
} from '../../state/segmentAgeAxis'
import type { SegmentDetailEvent } from '../../data/segmentDetails'
import { detailNodesForParent, promotedRelatedNodesForParent } from '../../data/segmentDetails'
import { nodeOverlapsViewport } from '../../state/effectiveNodeTime'
import {
  buildSegmentHighlightState,
  emphasisForNode,
  type SegmentEmphasis,
} from '../../state/segmentHighlight'
import { DISPLAY_TIERS_TOP_TO_BOTTOM } from '../../state/lod/displayTiers'
import type { TierExpansionMode } from '../../state/tierExpansion'
import type { TierRowLayoutMode } from '../../state/tierRowLayout'
import { getSegmentThickness } from '../../state/lod/timeflowMetrics'
import { isSegmentUnderlay } from '../../state/segmentUnderlay'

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
/** Vertical inset so underlay bands sit slightly inside the LOD row. */
export const UNDERLAY_BAND_INSET = 3
/** Label chip height for underlay segments (not tied to full band height). */
export const UNDERLAY_LABEL_HEIGHT = 14

export interface TierBandLayout {
  tier: LodTier
  tierBandIndex: number
  yTop: number
  height: number
  laneCount: number
  expansion: TierExpansionMode
  /** When true, all bands share one plot row (holistic overlap layout). */
  holistic?: boolean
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
  /** Meta timeframe painted behind other bars in the LOD row. */
  isUnderlay?: boolean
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
  /** Extra vertical space under the expanded parent for revealed highlight stacks. */
  highlightRevealHeight?: number
  /** Current time window — detail sub-rows outside it are omitted from layout. */
  viewport?: ViewportBounds | null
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
  underlayNodes: TimelineNode[]
} {
  const mainNodes: TimelineNode[] = []
  const detailNodes: TimelineNode[] = []
  const underlayNodes: TimelineNode[] = []
  for (const node of tierNodes) {
    if (node.metadata?.isDetail === true) detailNodes.push(node)
    else if (isSegmentUnderlay(node)) underlayNodes.push(node)
    else mainNodes.push(node)
  }
  return { mainNodes, detailNodes, underlayNodes }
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

function computeTierLaneHeights(
  tierNodes: TimelineNode[],
  mode: TierExpansionMode,
  expandedNodeId: string | null,
): number[] {
  if (mode === 'collapsed' || tierNodes.length === 0) return []
  const { mainNodes, detailNodes } = splitTierNodes(tierNodes)
  if (mainNodes.length === 0 && detailNodes.length === 0) return []
  const packed = packTierWithDetailsBelowParent(mainNodes, detailNodes, expandedNodeId)
  const laneCount = maxLaneIndex(packed)
  const heights = new Array(laneCount).fill(0)
  for (const { node, tierLane } of packed) {
    if (tierLane >= 0 && tierLane < laneCount) {
      const h = getSegmentThickness(node)
      if (h > heights[tierLane]) {
        heights[tierLane] = h
      }
    }
  }
  return heights
}

function naturalBandHeight(laneHeights: number[], mode: TierExpansionMode, hasUnderlays = false): number {
  if (mode === 'collapsed') return COLLAPSED_BAND_HEIGHT
  if (laneHeights.length === 0) {
    return hasUnderlays ? LANE_PAD_TOP + BAR_HEIGHT + 8 : COLLAPSED_BAND_HEIGHT
  }
  const sumHeights = laneHeights.reduce((sum, h) => sum + h, 0)
  return LANE_PAD_TOP + sumHeights + (laneHeights.length - 1) * LANE_GAP + 4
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
  const { mainNodes, detailNodes, underlayNodes } = splitTierNodes(tierNodes)
  const packed = packTierWithDetailsBelowParent(mainNodes, detailNodes, expandedNodeId)

  const laneHeights = computeTierLaneHeights(tierNodes, band.expansion, expandedNodeId)
  const laneYOffsets = new Array(laneHeights.length).fill(0)
  let currentY = band.yTop + LANE_PAD_TOP
  for (let l = 0; l < laneHeights.length; l++) {
    laneYOffsets[l] = currentY
    currentY += laneHeights[l] + LANE_GAP
  }

  const foregroundRows: LaidOutNode[] = packed.map(({ node, tierLane }) => {
    const isDetail = node.metadata?.isDetail === true
    const isCollection = node.metadata?.isCollectionExpand === true
    const barHeight = getSegmentThickness(node)
    const laneMaxHeight = laneHeights[tierLane] ?? BAR_HEIGHT
    const yBase = laneYOffsets[tierLane] ?? (band.yTop + LANE_PAD_TOP)
    const y = yBase + (laneMaxHeight - barHeight) / 2

    return {
      node,
      y,
      barHeight,
      tier: node.lod_tier,
      tierLane,
      tierBandIndex: band.tierBandIndex,
      isDetail,
      isCollection,
      isSelected: node.id === selectedNodeId,
      isExpandedParent: node.id === expandedNodeId && !isDetail,
      emphasis: emphasisForNode(node.id, highlightState),
    }
  })

  let underlayTop = band.yTop + UNDERLAY_BAND_INSET
  let underlayHeight = Math.max(band.height - UNDERLAY_BAND_INSET * 2, UNDERLAY_LABEL_HEIGHT + 4)
  if (foregroundRows.length > 0) {
    const y0 = Math.min(...foregroundRows.map((r) => r.y))
    const y1 = Math.max(...foregroundRows.map((r) => r.y + r.barHeight))
    underlayTop = Math.max(band.yTop + UNDERLAY_BAND_INSET, y0 - 5)
    underlayHeight = Math.max(y1 - underlayTop + 5, UNDERLAY_LABEL_HEIGHT + 4)
    const bandBottom = band.yTop + band.height - UNDERLAY_BAND_INSET
    underlayHeight = Math.min(underlayHeight, bandBottom - underlayTop)
  }

  const underlayRows: LaidOutNode[] = underlayNodes.map((node) => ({
    node,
    y: underlayTop,
    barHeight: underlayHeight,
    tier: node.lod_tier,
    tierLane: -1,
    tierBandIndex: band.tierBandIndex,
    isUnderlay: true,
    isSelected: node.id === selectedNodeId,
    isExpandedParent: node.id === expandedNodeId,
    emphasis: emphasisForNode(node.id, highlightState),
  }))

  return [...underlayRows, ...foregroundRows]
}


export interface TimelineLayout {
  bands: TierBandLayout[]
  rows: LaidOutNode[]
  plotHeight: number
  /** Extra px under the expanded group for highlight/label stacks. */
  highlightRevealHeight?: number
}

function nodesForLayout(
  nodes: TimelineNode[],
  expandedNodeId: string | null,
  expandedDetails: SegmentDetailEvent[],
  viewport?: ViewportBounds | null,
): TimelineNode[] {
  if (!expandedNodeId || expandedDetails.length === 0) return nodes
  const parent = nodes.find((n) => n.id === expandedNodeId)
  if (!parent) return nodes
  let detailNodes = detailNodesForParent(parent, expandedDetails)
  // Only reserve vertical lanes for details that fall in the visible time window.
  // Otherwise a zoomed-in view still grows a tall empty expand zone for off-screen events.
  if (viewport) {
    detailNodes = detailNodes.filter((n) => nodeOverlapsViewport(n, viewport))
  }
  const promotedNodes = promotedRelatedNodesForParent(parent, expandedDetails, nodes).filter(
    (n) => !viewport || nodeOverlapsViewport(n, viewport),
  )
  return [...nodes, ...detailNodes, ...promotedNodes]
}

/** Natural band heights — content may exceed viewport and scroll vertically. */
export function layoutTimeline(
  nodes: TimelineNode[],
  expansion: Record<LodTier, TierExpansionMode>,
  layoutOptions: TimelineLayoutOptions = {},
  displayTiers: readonly LodTier[] = DISPLAY_TIERS_TOP_TO_BOTTOM,
  rowLayoutMode: TierRowLayoutMode = 'combined',
): TimelineLayout {
  const expandedNodeId = layoutOptions.expandedNodeId ?? null
  const expandedDetails = layoutOptions.expandedDetails ?? []
  const layoutNodes = nodesForLayout(
    nodes,
    expandedNodeId,
    expandedDetails,
    layoutOptions.viewport,
  )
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

  if (rowLayoutMode === 'divided') {
    return layoutTimelineDivided(
      byTier,
      expansion,
      displayTiers,
      expandedNodeId,
      layoutOptionsWithNodes,
    )
  }

  return layoutTimelineCombined(
    byTier,
    expansion,
    displayTiers,
    expandedNodeId,
    layoutOptionsWithNodes,
  )
}

function layoutTimelineCombined(
  byTier: Map<LodTier, TimelineNode[]>,
  expansion: Record<LodTier, TierExpansionMode>,
  displayTiers: readonly LodTier[],
  expandedNodeId: string | null,
  layoutOptionsWithNodes: TimelineLayoutOptions,
): TimelineLayout {
  const activeTiers = displayTiers.filter((tier) => (expansion[tier] ?? 'compact') !== 'collapsed')
  const holisticNodes: TimelineNode[] = []
  for (const tier of activeTiers) {
    holisticNodes.push(...(byTier.get(tier) ?? []))
  }

  const laneHeights = computeTierLaneHeights(holisticNodes, 'compact', expandedNodeId)
  const hasUnderlays = holisticNodes.some(isSegmentUnderlay)
  const holisticHeight =
    activeTiers.length === 0
      ? COLLAPSED_BAND_HEIGHT
      : naturalBandHeight(laneHeights, 'compact', hasUnderlays)

  const holisticBand: TierBandLayout = {
    tier: activeTiers[0] ?? displayTiers[0],
    tierBandIndex: 0,
    yTop: 0,
    height: holisticHeight,
    laneCount: laneHeights.length,
    expansion: 'compact',
    holistic: true,
  }

  const bands: TierBandLayout[] = displayTiers.map((tier, tierBandIndex) => ({
    tier,
    tierBandIndex,
    yTop: 0,
    height: holisticHeight,
    laneCount: laneHeights.length,
    expansion: expansion[tier] ?? 'compact',
    holistic: true,
  }))

  const plotHeight = Math.max(holisticHeight, COLLAPSED_BAND_HEIGHT)

  const rows: LaidOutNode[] =
    activeTiers.length > 0
      ? placeNodesInBand(holisticBand, holisticNodes, layoutOptionsWithNodes)
      : []

  return finalizeTimelineLayout(rows, bands, plotHeight, layoutOptionsWithNodes)
}

function layoutTimelineDivided(
  byTier: Map<LodTier, TimelineNode[]>,
  expansion: Record<LodTier, TierExpansionMode>,
  displayTiers: readonly LodTier[],
  expandedNodeId: string | null,
  layoutOptionsWithNodes: TimelineLayoutOptions,
): TimelineLayout {
  const bands: TierBandLayout[] = []
  let yTop = 0
  let tierBandIndex = 0

  for (const tier of displayTiers) {
    const mode = expansion[tier] ?? 'compact'
    const tierNodes = byTier.get(tier) ?? []
    const laneHeights = computeTierLaneHeights(tierNodes, mode, expandedNodeId)
    const height = naturalBandHeight(laneHeights, mode, tierNodes.some(isSegmentUnderlay))

    bands.push({
      tier,
      tierBandIndex,
      yTop,
      height,
      laneCount: laneHeights.length,
      expansion: mode,
      holistic: false,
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

  return finalizeTimelineLayout(rows, bands, plotHeight, layoutOptionsWithNodes)
}

function finalizeTimelineLayout(
  rows: LaidOutNode[],
  bands: TierBandLayout[],
  plotHeight: number,
  layoutOptions: TimelineLayoutOptions,
): TimelineLayout {
  const expanded = layoutOptions.expandedNodeId ?? null
  const reveal = layoutOptions.highlightRevealHeight ?? 0
  shiftRowsForHighlightReveal(rows, expanded, reveal)
  shiftRowsForSegmentAxis(rows, expanded)
  syncBandsAfterRowShifts(bands, rows, expanded, reveal)

  let totalHeight = plotHeight
  for (const band of bands) {
    totalHeight = Math.max(totalHeight, band.yTop + band.height)
  }
  for (const row of rows) {
    totalHeight = Math.max(totalHeight, row.y + row.barHeight)
  }
  if (expanded) {
    const group = expandedGroupBottom(rows, expanded)
    if (group) {
      totalHeight = Math.max(
        totalHeight,
        group.bottom + reveal + SEGMENT_AXIS_GAP + SEGMENT_AXIS_HEIGHT + 6,
      )
    }
  }

  return { bands, rows, plotHeight: totalHeight, highlightRevealHeight: reveal }
}

/**
 * Row shifts (expand reveal / age axis) move content without rewriting band boxes.
 * Recompute each band from its rows so tier labels and band fills stay aligned.
 */
function syncBandsAfterRowShifts(
  bands: TierBandLayout[],
  rows: LaidOutNode[],
  expandedNodeId: string | null,
  reveal: number,
): void {
  if (bands.length === 0) return

  const byBand = new Map<number, LaidOutNode[]>()
  for (const row of rows) {
    const list = byBand.get(row.tierBandIndex) ?? []
    list.push(row)
    byBand.set(row.tierBandIndex, list)
  }

  const group = expandedGroupBottom(rows, expandedNodeId)
  const expandedBandIndex =
    group && !group.parent.isDetail ? group.parent.tierBandIndex : null
  const expandPad =
    group != null ? reveal + SEGMENT_AXIS_GAP + SEGMENT_AXIS_HEIGHT : 0

  for (const band of bands) {
    const tierRows = byBand.get(band.tierBandIndex) ?? []
    if (tierRows.length === 0) continue

    const contentTop = Math.min(...tierRows.map((r) => r.y))
    let contentBottom = Math.max(...tierRows.map((r) => r.y + r.barHeight))
    if (expandedBandIndex === band.tierBandIndex && group) {
      contentBottom = Math.max(contentBottom, group.bottom + expandPad)
    }

    // Whole-band slide (tiers below an expand): follow the rows.
    if (contentTop > band.yTop + band.height - 0.5) {
      band.yTop = Math.max(0, contentTop - LANE_PAD_TOP)
    }

    band.height = Math.max(band.height, contentBottom - band.yTop)
  }
}

/** @deprecated Use computeTierLaneHeights via layoutTimeline; kept for tests if any. */
export function tierLaneCount(tierNodes: TimelineNode[], mode: TierExpansionMode): number {
  return computeTierLaneHeights(tierNodes, mode, null).length
}
