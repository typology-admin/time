import type { TimelineNode } from '../data/types/timeline'

/**
 * Curated demo ages / periods that read as LOD-row context bands
 * rather than ordinary foreground bars.
 */
export const UNDERLAY_DEMO_SLUGS = new Set([
  'bronze-age',
  'iron-age',
  'medieval',
  'renaissance-era',
  'discovery',
  'enlightenment',
  'viking-age',
])

export function demoSlugFromNodeId(id: string): string | null {
  return id.startsWith('demo-') ? id.slice('demo-'.length) : null
}

/** Meta timeframe segments painted as rounded underlays behind other bars in the LOD row. */
export function isSegmentUnderlay(node: TimelineNode): boolean {
  const role = node.metadata?.visualRole
  if (role === 'underlay') return true
  if (role === 'foreground') return false
  if (node.metadata?.isDetail === true || node.metadata?.isCollectionExpand === true) return false
  const slug = demoSlugFromNodeId(node.id)
  return slug != null && UNDERLAY_DEMO_SLUGS.has(slug)
}
