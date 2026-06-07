import type { LodTier } from './timeline'

export type LodRevealMode = 'default' | 'zoom' | 'search' | 'manual'

export interface LodBand {
  id: LodTier
  slug: string
  label: string
  short_label: string
  description: string
  scale_order: number
  scale_group: string
  default_visible: boolean
  reveal_mode: LodRevealMode
  min_zoom: number | null
  max_zoom: number | null
  search_aliases: string[]
  wikidata_hints: Record<string, unknown>
}

export type SegmentExpansionMode = 'detail' | 'collection'

export interface CollectionExpandMeta {
  isCollectionExpand: true
  expansionSourceId: string
  expansionSourceQid: string | null
}

export function isCollectionExpandNode(node: { metadata?: Record<string, unknown> }): boolean {
  return node.metadata?.isCollectionExpand === true
}

export function isDetailExpandNode(node: { metadata?: Record<string, unknown> }): boolean {
  return node.metadata?.isDetail === true
}
