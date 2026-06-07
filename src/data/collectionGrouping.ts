import type { CollectionGroupMode, CollectionGroupRef } from './types/collectionGroup'
import type { WikidataCollectionItem } from './fetchWikidataCollection'

const UNGROUPED = 'ungrouped'

function ref(id: string, label: string, qid?: string | null): CollectionGroupRef {
  return { id, label, qid: qid ?? null }
}

function outerRef(item: WikidataCollectionItem, mode: CollectionGroupMode): CollectionGroupRef {
  switch (mode) {
    case 'label':
      return item.labelQid
        ? ref(`label:${item.labelQid}`, item.labelLabel ?? item.labelQid, item.labelQid)
        : ref(`${UNGROUPED}:label`, 'Independent / unknown label')
    case 'country':
      return item.countryQid
        ? ref(`country:${item.countryQid}`, item.countryLabel ?? item.countryQid, item.countryQid)
        : ref(`${UNGROUPED}:country`, 'Unknown country')
    case 'subgenre':
      return item.subgenreQid
        ? ref(`subgenre:${item.subgenreQid}`, item.subgenreLabel ?? item.subgenreQid, item.subgenreQid)
        : ref(`${UNGROUPED}:subgenre`, 'General')
    case 'band':
    default:
      return item.bandQid
        ? ref(`band:${item.bandQid}`, item.bandLabel ?? item.bandQid, item.bandQid)
        : ref(`${UNGROUPED}:band`, 'Solo / unknown band')
  }
}

function innerBandRef(item: WikidataCollectionItem): CollectionGroupRef | null {
  if (!item.bandQid) return null
  return ref(`band:${item.bandQid}`, item.bandLabel ?? item.bandQid, item.bandQid)
}

/** Two-level path: outer cluster (label/country/subgenre) → inner band → person. */
export function buildCollectionGroupPath(
  item: WikidataCollectionItem,
  mode: CollectionGroupMode,
): CollectionGroupRef[] {
  const outer = outerRef(item, mode)
  if (mode === 'band') return [outer]
  const band = innerBandRef(item)
  if (band && band.id !== outer.id) return [outer, band]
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
