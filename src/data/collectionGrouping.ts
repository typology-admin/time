import type { CollectionGroupMode, CollectionGroupRef } from './types/collectionGroup'
import type { WikidataCollectionItem } from './fetchWikidataCollection'

const UNGROUPED = 'ungrouped'

function ref(id: string, label: string, qid?: string | null): CollectionGroupRef {
  return { id, label, qid: qid ?? null }
}

function organizationRef(item: WikidataCollectionItem): CollectionGroupRef {
  const qid = item.organizationQid ?? item.bandQid ?? item.labelQid
  const label =
    item.organizationLabel ?? item.bandLabel ?? item.labelLabel ?? qid ?? 'Related figure'
  return qid
    ? ref(`org:${qid}`, label, qid)
    : ref(`${UNGROUPED}:org`, 'Related figures')
}

function outerRef(item: WikidataCollectionItem, mode: CollectionGroupMode): CollectionGroupRef {
  switch (mode) {
    case 'country': {
      const qid = item.countryQid
      return qid
        ? ref(`country:${qid}`, item.countryLabel ?? qid, qid)
        : ref(`${UNGROUPED}:country`, 'Unknown region')
    }
    case 'category': {
      const qid = item.categoryQid ?? item.subgenreQid
      const label = item.categoryLabel ?? item.subgenreLabel ?? qid ?? 'General'
      return qid ? ref(`category:${qid}`, label, qid) : ref(`${UNGROUPED}:category`, 'General')
    }
    case 'container': {
      const qid = item.containerQid
      return qid
        ? ref(`container:${qid}`, item.containerLabel ?? qid, qid)
        : ref(`${UNGROUPED}:container`, 'Ungrouped')
    }
    case 'organization':
    default:
      return organizationRef(item)
  }
}

function innerOrganizationRef(item: WikidataCollectionItem): CollectionGroupRef | null {
  const org = organizationRef(item)
  if (org.id.startsWith(`${UNGROUPED}:`)) return null
  return org
}

/** Two-level path: outer cluster → optional organization → entity. */
export function buildCollectionGroupPath(
  item: WikidataCollectionItem,
  mode: CollectionGroupMode,
): CollectionGroupRef[] {
  const outer = outerRef(item, mode)
  if (mode === 'organization') return [outer]
  const inner = innerOrganizationRef(item)
  if (inner && inner.id !== outer.id) return [outer, inner]
  return [outer]
}

export function groupSortKey(path: CollectionGroupRef[]): string {
  return path.map((p) => p.label.toLowerCase()).join('\0')
}

export interface CollectionGroupBlock {
  path: CollectionGroupRef[]
  memberQids: string[]
}

export function buildCollectionGroupBlocks(
  items: WikidataCollectionItem[],
  mode: CollectionGroupMode,
): CollectionGroupBlock[] {
  const map = new Map<string, CollectionGroupBlock>()
  for (const item of items) {
    const path = buildCollectionGroupPath(item, mode)
    const key = path.map((p) => p.id).join('/')
    const block = map.get(key) ?? { path, memberQids: [] }
    block.memberQids.push(item.qid)
    map.set(key, block)
  }
  return [...map.values()].sort((a, b) => groupSortKey(a.path).localeCompare(groupSortKey(b.path)))
}

export function summarizeCollectionGroups(
  items: WikidataCollectionItem[],
  mode: CollectionGroupMode,
): { outerGroupCount: number; blocks: CollectionGroupBlock[] } {
  const blocks = buildCollectionGroupBlocks(items, mode)
  const outerIds = new Set(blocks.map((b) => b.path[0]?.id).filter(Boolean))
  return { outerGroupCount: outerIds.size, blocks }
}
