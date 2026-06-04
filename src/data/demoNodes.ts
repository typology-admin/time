import type { LodTier, TimelineNode, ViewportBounds } from './types/timeline'
import catalog from './demo-catalog.json'

type CatalogRow = [
  slug: string,
  entityType: string,
  title: string,
  timeStart: number,
  timeEnd: number,
  lodTier: LodTier,
  category: string,
  wikidataId: string,
  facet?: string | null,
]

/** Client-side demo mesh (merged with API results; works offline). */
export const DEMO_TIMELINE_NODES: TimelineNode[] = (catalog as CatalogRow[]).map(
  ([slug, entityType, title, timeStart, timeEnd, lodTier, category, wikidataId, facet]) => ({
    id: `demo-${slug}`,
    mesh_source: 'global' as const,
    owner_id: null,
    entity_type: entityType,
    title,
    time_start: timeStart,
    time_end: timeEnd,
    lod_tier: lodTier,
    metadata: {
      category,
      demo: true,
      ...(facet ? { facet } : {}),
      ...(wikidataId.startsWith('FT:')
        ? {
            source: 'futuretimeline.net',
            sourceUrl: 'https://www.futuretimeline.net/',
          }
        : {}),
    },
    wikidata_id: wikidataId,
  }),
)

export function demoNodesInViewport(viewport: ViewportBounds): TimelineNode[] {
  return DEMO_TIMELINE_NODES.filter(
    (n) => n.time_end >= viewport.timeMin && n.time_start <= viewport.timeMax,
  )
}

export function mergeWithDemoNodes(remote: TimelineNode[], viewport: ViewportBounds): TimelineNode[] {
  const seen = new Set(remote.map((n) => n.wikidata_id ?? n.id))
  const extras = demoNodesInViewport(viewport).filter((n) => !seen.has(n.wikidata_id ?? n.id))
  return extras.length ? [...remote, ...extras] : remote
}
