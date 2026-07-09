import {
  buildCollectionGroupPath,
  groupSortKey,
  summarizeCollectionGroups,
} from './collectionGrouping'
import { fetchWikidataCollection } from './fetchWikidataCollection'
import { DEMO_TIMELINE_NODES } from './demoNodes'
import { relatedSlugsForAnchor } from './segmentRelations'
import { anchorNodesForTheme } from './segmentThemes'
import type { CollectionExpansionSummary, CollectionGroupMode } from './types/collectionGroup'
import { normalizeCollectionGroupMode } from './types/collectionGroup'
import type { WikidataCollectionItem } from './fetchWikidataCollection'
import type { LodTier, TimelineNode, ViewportBounds } from './types/timeline'

export interface CollectionLoadResult {
  nodes: TimelineNode[]
  summary: CollectionExpansionSummary
}

function shortAnchorTitle(parent: TimelineNode): string {
  return parent.title.replace(/\s*\([^)]*\)\s*/g, '').trim()
}

function isEraAnchor(parent: TimelineNode): boolean {
  return (
    parent.entity_type === 'era' ||
    parent.lod_tier === 'tier_3_era' ||
    String(parent.metadata?.category ?? '') === 'history'
  )
}

/** Pick grouping mode from anchor type (eras → parent topic, movements → category). */
export function resolveCollectionGroupMode(parent: TimelineNode): CollectionGroupMode {
  if (isEraAnchor(parent)) return 'container'
  if (
    parent.entity_type === 'movement' ||
    parent.lod_tier === 'tier_4_cultural' ||
    String(parent.metadata?.category ?? '').includes('music')
  ) {
    return 'category'
  }
  return 'organization'
}

function curatedCollectionItem(parent: TimelineNode, row: TimelineNode): WikidataCollectionItem {
  const qid = row.wikidata_id ?? row.id
  const entityType =
    typeof row.metadata?.category === 'string' ? row.metadata.category : row.entity_type
  const item: WikidataCollectionItem = {
    qid,
    title: row.title,
    time_start: row.time_start,
    time_end: row.time_end,
    entityType,
    organizationLabel:
      (typeof row.metadata?.organizationLabel === 'string' ? row.metadata.organizationLabel : null) ??
      (typeof row.metadata?.bandLabel === 'string' ? row.metadata.bandLabel : null),
    categoryLabel:
      (typeof row.metadata?.categoryLabel === 'string' ? row.metadata.categoryLabel : null) ??
      (typeof row.metadata?.facet === 'string' ? row.metadata.facet : null),
    countryLabel: typeof row.metadata?.countryLabel === 'string' ? row.metadata.countryLabel : null,
    containerLabel:
      typeof row.metadata?.containerLabel === 'string' ? row.metadata.containerLabel : null,
  }

  const anchorTitle = shortAnchorTitle(parent)
  const parentQid = parent.wikidata_id

  if (isEraAnchor(parent)) {
    if (parentQid) {
      item.containerQid = parentQid
      item.containerLabel = anchorTitle
    }
    if (row.entity_type === 'person' || row.lod_tier === 'tier_5_human') {
      item.organizationQid = parentQid ?? undefined
      item.organizationLabel = 'Emperors & rulers'
    } else {
      item.categoryLabel = String(row.metadata?.category ?? row.entity_type)
    }
    return item
  }

  if (parent.entity_type === 'person') {
    item.organizationLabel = 'Contemporaries & context'
    return item
  }

  if (parentQid) {
    item.organizationQid = parentQid
    item.organizationLabel = anchorTitle
  }

  return item
}

function isWikidataQid(id: string | null): boolean {
  return id != null && /^Q\d+/i.test(id)
}

function entityTypeForItem(item: WikidataCollectionItem, parent: TimelineNode): string {
  if (item.entityType) return item.entityType
  const parentCategory = String(parent.metadata?.category ?? '')
  if (parentCategory === 'person') return 'person'
  if (parentCategory.includes('org') || parentCategory === 'company') return 'organization'
  return 'entity'
}

function normalizeCollectionQid(qid: string): string | null {
  const match = qid.match(/^(Q\d+)/i)
  return match ? match[1].toUpperCase() : null
}

function lodTierForCollectionItem(item: WikidataCollectionItem, parent: TimelineNode): LodTier {
  const itemQid = normalizeCollectionQid(item.qid)
  const demo = itemQid
    ? DEMO_TIMELINE_NODES.find(
        (n) => normalizeCollectionQid(n.wikidata_id ?? '') === itemQid,
      )
    : undefined
  if (demo) return demo.lod_tier

  const entityType = String(item.entityType ?? '').toLowerCase()
  if (entityType === 'person') return 'tier_5_human'
  if (['history', 'era', 'geopolitics', 'region', 'event'].includes(entityType)) return 'tier_3_era'
  if (['music', 'art', 'literature', 'culture', 'movement', 'film', 'theatre', 'design'].includes(entityType)) {
    return 'tier_4_cultural'
  }
  if (['science', 'philosophy'].includes(entityType)) return 'tier_6_science'
  if (entityType === 'evolution') return 'tier_3_evolution'

  if (parent.lod_tier === 'tier_5_human') return 'tier_4_cultural'
  return parent.lod_tier
}

function targetTierForCollection(parent: TimelineNode): LodTier {
  const raw = parent.metadata?.collectionTargetTier
  if (typeof raw === 'string') return raw as LodTier
  return parent.lod_tier
}

export function collectionNodesForParent(
  parent: TimelineNode,
  items: WikidataCollectionItem[],
  groupMode: CollectionGroupMode,
  totalEstimate: number | null,
): TimelineNode[] {
  const defaultTier = targetTierForCollection(parent)
  const { outerGroupCount } = summarizeCollectionGroups(items, groupMode)

  return items.map((item) => {
    const path = buildCollectionGroupPath(item, groupMode)
    const entityType = entityTypeForItem(item, parent)
    const lodTier = lodTierForCollectionItem(item, parent) ?? defaultTier
    return {
      id: `${parent.id}--collection-${item.qid.toLowerCase()}`,
      mesh_source: 'global' as const,
      owner_id: null,
      entity_type: entityType,
      title: item.title,
      time_start: item.time_start,
      time_end: item.time_end,
      lod_tier: lodTier,
      metadata: {
        category: entityType,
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
        organizationQid: item.organizationQid ?? item.bandQid ?? null,
        organizationLabel: item.organizationLabel ?? item.bandLabel ?? null,
        categoryLabel: item.categoryLabel ?? item.subgenreLabel ?? null,
        countryLabel: item.countryLabel ?? null,
        containerLabel: item.containerLabel ?? null,
      },
      wikidata_id: item.qid,
    }
  })
}

function loadCuratedRelations(parent: TimelineNode): TimelineNode[] {
  const slugs = relatedSlugsForAnchor(parent)
  if (!slugs.length) return []

  const rows: TimelineNode[] = []
  const seen = new Set<string>([parent.id, parent.wikidata_id ?? ''])

  for (const slug of slugs) {
    const demo = DEMO_TIMELINE_NODES.find((n) => n.id === `demo-${slug}`)
    if (!demo) continue
    const dedupeKey = demo.wikidata_id ?? demo.id
    if (seen.has(dedupeKey)) continue
    seen.add(dedupeKey)
    rows.push(demo)
  }

  return rows
}

function wrapPreloadedAsCollection(
  parent: TimelineNode,
  rows: TimelineNode[],
  groupMode: CollectionGroupMode,
): CollectionLoadResult {
  const effectiveMode = groupMode === 'organization' ? resolveCollectionGroupMode(parent) : groupMode
  const pseudoItems: WikidataCollectionItem[] = rows.map((n) => curatedCollectionItem(parent, n))

  const nodes = collectionNodesForParent(parent, pseudoItems, effectiveMode, null)
  return {
    nodes,
    summary: {
      sourceId: parent.id,
      sourceTitle: parent.title,
      groupMode: effectiveMode,
      shownCount: nodes.length,
      totalEstimate: null,
      outerGroupCount: summarizeCollectionGroups(pseudoItems, effectiveMode).outerGroupCount,
    },
  }
}

/** Collection expansion: preloaded search first, then grouped Wikidata SPARQL. */
export async function loadCollectionExpansion(
  parent: TimelineNode,
  viewport: ViewportBounds,
  groupMode: CollectionGroupMode = 'organization',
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

  const curatedSlugs = relatedSlugsForAnchor(parent)
  const curated = loadCuratedRelations(parent)
  if (curated.length >= 1) {
    return wrapPreloadedAsCollection(parent, curated, groupMode)
  }

  // Curated graph defined but catalog rows missing — avoid noisy Wikidata fallback.
  if (curatedSlugs.length > 0) {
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

function mergeCollectionIntoNode(base: TimelineNode, overlay: TimelineNode): TimelineNode {
  return {
    ...base,
    metadata: {
      ...base.metadata,
      ...overlay.metadata,
      isCollectionExpand: true,
      expansionSourceId: overlay.metadata?.expansionSourceId,
      expansionSourceQid: overlay.metadata?.expansionSourceQid,
      collectionGroupMode: overlay.metadata?.collectionGroupMode,
      collectionGroupPath: overlay.metadata?.collectionGroupPath,
      collectionOuterGroupId: overlay.metadata?.collectionOuterGroupId,
      collectionInnerGroupId: overlay.metadata?.collectionInnerGroupId,
      collectionSummary: overlay.metadata?.collectionSummary,
    },
  }
}

export function mergeCollectionNodes(
  baseNodes: TimelineNode[],
  collectionNodes: TimelineNode[],
): TimelineNode[] {
  if (!collectionNodes.length) return baseNodes

  const byWikidata = new Map<string, TimelineNode>()
  const byId = new Map<string, TimelineNode>()
  for (const cn of collectionNodes) {
    byId.set(cn.id, cn)
    if (cn.wikidata_id) byWikidata.set(cn.wikidata_id.toLowerCase(), cn)
  }

  const matchedWikidata = new Set<string>()
  const merged = baseNodes.map((base) => {
    const key = base.wikidata_id?.toLowerCase()
    const overlay = key ? byWikidata.get(key) : undefined
    if (!overlay) return base
    matchedWikidata.add(key!)
    return mergeCollectionIntoNode(base, overlay)
  })

  const extra = collectionNodes.filter((cn) => {
    if (merged.some((n) => n.id === cn.id)) return false
    const key = cn.wikidata_id?.toLowerCase()
    if (key && matchedWikidata.has(key)) return false
    return true
  })

  return extra.length ? [...merged, ...extra] : merged
}

export function tiersNeededForCollection(nodes: TimelineNode[]): LodTier[] {
  const tiers = new Set<LodTier>()
  for (const n of nodes) {
    if (n.metadata?.isCollectionExpand === true) tiers.add(n.lod_tier)
  }
  return [...tiers]
}

export function dedupeCollectionNodesByWikidata(nodes: TimelineNode[]): TimelineNode[] {
  const seen = new Map<string, TimelineNode>()
  for (const node of nodes) {
    const key = node.wikidata_id?.toLowerCase() ?? node.id
    if (!seen.has(key)) seen.set(key, node)
  }
  return [...seen.values()]
}

export interface ThemeRelationLoadResult {
  nodes: TimelineNode[]
  tiers: LodTier[]
  anchorIds: string[]
}

/** Load curated/Wikidata relation expansions for every anchor in a theme. */
export async function loadThemeRelationExpansions(
  themeId: string,
  viewport: ViewportBounds,
): Promise<ThemeRelationLoadResult> {
  const anchors = anchorNodesForTheme(themeId)
  if (!anchors.length) {
    return { nodes: [], tiers: [], anchorIds: [] }
  }

  const results = await Promise.all(
    anchors.map((parent) =>
      loadCollectionExpansion(parent, viewport, resolveCollectionGroupMode(parent)),
    ),
  )

  const nodes = dedupeCollectionNodesByWikidata(results.flatMap((r) => r.nodes))
  const tiers = tiersNeededForCollection(nodes)

  return {
    nodes,
    tiers,
    anchorIds: anchors.map((a) => a.id),
  }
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
    groupMode: normalizeCollectionGroupMode(
      typeof groupMode === 'string' ? groupMode : undefined,
    ),
    shownCount: nodes.filter(
      (n) =>
        n.metadata?.isCollectionExpand === true && n.metadata?.expansionSourceId === sourceId,
    ).length,
    totalEstimate: typeof s.totalEstimate === 'number' ? s.totalEstimate : null,
    outerGroupCount: typeof s.outerGroupCount === 'number' ? s.outerGroupCount : 0,
  }
}
