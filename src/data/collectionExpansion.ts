import {
  buildCollectionGroupPath,
  groupSortKey,
  summarizeCollectionGroups,
} from './collectionGrouping'
import { fetchWikidataCollection } from './fetchWikidataCollection'
import { searchTimelineNodes } from './queries/searchTimelineNodes'
import type { CollectionGroupMode, CollectionExpansionSummary } from './types/collectionGroup'
import type { WikidataCollectionItem } from './fetchWikidataCollection'
import type { LodTier, TimelineNode, ViewportBounds } from './types/timeline'

export interface CollectionLoadResult {
  nodes: TimelineNode[]
  summary: CollectionExpansionSummary
}

function isWikidataQid(id: string | null): boolean {
  return id != null && /^Q\d+/i.test(id)
}

function targetTierForCollection(parent: TimelineNode): LodTier {
  const raw = parent.metadata?.collectionTargetTier
  if (typeof raw === 'string') return raw as LodTier

  const category = String(parent.metadata?.category ?? '')
  const facet = String(parent.metadata?.facet ?? '')

  if (category === 'person' || facet === 'person') return 'tier_5_human'
  if (category === 'music-genre' || category === 'music' || facet === 'punk') return 'tier_5_human'
  if (parent.lod_tier === 'tier_4_cultural') return 'tier_5_human'
  if (parent.lod_tier === 'tier_3_era') return 'tier_5_human'
  return parent.lod_tier
}

export function collectionNodesForParent(
  parent: TimelineNode,
  items: WikidataCollectionItem[],
  groupMode: CollectionGroupMode,
  totalEstimate: number | null,
): TimelineNode[] {
  const lodTier = targetTierForCollection(parent)
  const { outerGroupCount } = summarizeCollectionGroups(items, groupMode)

  return items.map((item) => {
    const path = buildCollectionGroupPath(item, groupMode)
    return {
      id: `${parent.id}--collection-${item.qid.toLowerCase()}`,
      mesh_source: 'global' as const,
      owner_id: null,
      entity_type: 'person',
      title: item.title,
      time_start: item.time_start,
      time_end: item.time_end,
      lod_tier: lodTier,
      metadata: {
        category: 'person',
        parentId: parent.id,
        isCollectionExpand: true,
        expansionSourceId: parent.id,
        expansionSourceQid: parent.wikidata_id,
        collectionGroupMode: groupMode,
        collectionGroupPath: path,
        collectionOuterGroupId: path[0]?.id ?? null,
        collectionInnerGroupId: path[1]?.id ?? null,
        collectionSummary: {
          shownCount: items.length,
          totalEstimate,
          outerGroupCount,
        },
        bandQid: item.bandQid ?? null,
        bandLabel: item.bandLabel ?? null,
        subgenreLabel: item.subgenreLabel ?? null,
        countryLabel: item.countryLabel ?? null,
        labelLabel: item.labelLabel ?? null,
      },
      wikidata_id: item.qid,
    }
  })
}

async function searchPreloadedRelated(
  parent: TimelineNode,
  viewport: ViewportBounds,
): Promise<TimelineNode[]> {
  const facet = parent.metadata?.facet
  const category = parent.metadata?.category
  const query =
    (typeof facet === 'string' && facet.length > 0 ? facet : null) ??
    (typeof category === 'string' && category.length > 0 ? category : null) ??
    parent.title

  try {
    const rows = await searchTimelineNodes({
      query,
      viewport,
      visibilityLevels: ['featured', 'standard', 'extended', 'search_only'],
      limit: 48,
    })
    return rows.filter(
      (n) =>
        n.id !== parent.id &&
        n.metadata?.isDetail !== true &&
        n.metadata?.isCollectionExpand !== true &&
        (!parent.wikidata_id || n.wikidata_id !== parent.wikidata_id),
    )
  } catch {
    return []
  }
}

function wrapPreloadedAsCollection(
  parent: TimelineNode,
  rows: TimelineNode[],
  groupMode: CollectionGroupMode,
): CollectionLoadResult {
  const pseudoItems: WikidataCollectionItem[] = rows.map((n) => ({
    qid: n.wikidata_id ?? n.id,
    title: n.title,
    time_start: n.time_start,
    time_end: n.time_end,
    bandLabel: typeof n.metadata?.bandLabel === 'string' ? n.metadata.bandLabel : null,
  }))

  const nodes = collectionNodesForParent(parent, pseudoItems, groupMode, null)
  return {
    nodes,
    summary: {
      sourceId: parent.id,
      sourceTitle: parent.title,
      groupMode,
      shownCount: nodes.length,
      totalEstimate: null,
      outerGroupCount: summarizeCollectionGroups(pseudoItems, groupMode).outerGroupCount,
    },
  }
}

/** Collection expansion: preloaded search first, then grouped Wikidata SPARQL. */
export async function loadCollectionExpansion(
  parent: TimelineNode,
  viewport: ViewportBounds,
  groupMode: CollectionGroupMode = 'band',
): Promise<CollectionLoadResult> {
  if (parent.metadata?.isDetail === true || parent.metadata?.isCollectionExpand === true) {
    return {
      nodes: [],
      summary: {
        sourceId: parent.id,
        sourceTitle: parent.title,
        groupMode,
        shownCount: 0,
        totalEstimate: null,
        outerGroupCount: 0,
      },
    }
  }

  const preloaded = await searchPreloadedRelated(parent, viewport)
  if (preloaded.length >= 3) {
    return wrapPreloadedAsCollection(parent, preloaded, groupMode)
  }

  if (!isWikidataQid(parent.wikidata_id)) {
    return {
      nodes: [],
      summary: {
        sourceId: parent.id,
        sourceTitle: parent.title,
        groupMode,
        shownCount: 0,
        totalEstimate: null,
        outerGroupCount: 0,
      },
    }
  }

  const { items, totalEstimate } = await fetchWikidataCollection(parent.wikidata_id!, viewport)
  const nodes = collectionNodesForParent(parent, items, groupMode, totalEstimate)
  const { outerGroupCount } = summarizeCollectionGroups(items, groupMode)

  return {
    nodes,
    summary: {
      sourceId: parent.id,
      sourceTitle: parent.title,
      groupMode,
      shownCount: nodes.length,
      totalEstimate,
      outerGroupCount,
    },
  }
}

export function mergeCollectionNodes(
  baseNodes: TimelineNode[],
  collectionNodes: TimelineNode[],
): TimelineNode[] {
  if (!collectionNodes.length) return baseNodes
  const seenWikidata = new Set(
    baseNodes.map((n) => n.wikidata_id).filter((id): id is string => !!id),
  )
  const seenIds = new Set(baseNodes.map((n) => n.id))
  const extra = collectionNodes.filter((n) => {
    if (seenIds.has(n.id)) return false
    if (n.wikidata_id && seenWikidata.has(n.wikidata_id)) return false
    return true
  })
  return extra.length ? [...baseNodes, ...extra] : baseNodes
}

export function tiersNeededForCollection(nodes: TimelineNode[]): LodTier[] {
  const tiers = new Set<LodTier>()
  for (const n of nodes) {
    if (n.metadata?.isCollectionExpand === true) tiers.add(n.lod_tier)
  }
  return [...tiers]
}

/** Sort collection nodes for grouped lane packing (outer → inner → person). */
export function sortCollectionNodesForGrouping(nodes: TimelineNode[]): TimelineNode[] {
  const collection = nodes.filter((n) => n.metadata?.isCollectionExpand === true)
  const rest = nodes.filter((n) => n.metadata?.isCollectionExpand !== true)
  const sorted = [...collection].sort((a, b) => {
    const pathA = Array.isArray(a.metadata?.collectionGroupPath)
      ? (a.metadata.collectionGroupPath as { label?: string }[])
      : []
    const pathB = Array.isArray(b.metadata?.collectionGroupPath)
      ? (b.metadata.collectionGroupPath as { label?: string }[])
      : []
    const keyA = groupSortKey(
      pathA.map((p, i) => ({
        id: String(i),
        label: typeof p.label === 'string' ? p.label : '',
      })),
    )
    const keyB = groupSortKey(
      pathB.map((p, i) => ({
        id: String(i),
        label: typeof p.label === 'string' ? p.label : '',
      })),
    )
    if (keyA !== keyB) return keyA.localeCompare(keyB)
    return b.time_start - a.time_start
  })
  return [...rest, ...sorted]
}

export function collectionSummaryFromNodes(
  nodes: TimelineNode[],
  sourceId: string,
): CollectionExpansionSummary | null {
  const sample = nodes.find(
    (n) => n.metadata?.isCollectionExpand === true && n.metadata?.expansionSourceId === sourceId,
  )
  if (!sample) return null
  const raw = sample.metadata?.collectionSummary
  if (raw == null || typeof raw !== 'object') return null
  const s = raw as Record<string, unknown>
  const groupMode = sample.metadata?.collectionGroupMode
  return {
    sourceId,
    sourceTitle: '',
    groupMode: (typeof groupMode === 'string' ? groupMode : 'band') as CollectionGroupMode,
    shownCount: nodes.filter(
      (n) =>
        n.metadata?.isCollectionExpand === true && n.metadata?.expansionSourceId === sourceId,
    ).length,
    totalEstimate: typeof s.totalEstimate === 'number' ? s.totalEstimate : null,
    outerGroupCount: typeof s.outerGroupCount === 'number' ? s.outerGroupCount : 0,
  }
}
