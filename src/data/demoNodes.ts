import type { LodTier, TimelineNode, ViewportBounds } from './types/timeline'
import { nodeOverlapsViewport } from '../state/effectiveNodeTime'
import officeTermsBySlug from './office-terms-by-slug.json'
import segmentDetailsBySlug from './segment-details-by-slug.json'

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

function catalogRowToNode(
  slug: string,
  entityType: string,
  title: string,
  timeStart: number,
  timeEnd: number,
  lodTier: LodTier,
  category: string,
  wikidataId: string,
  facet?: string | null,
): TimelineNode {
  return {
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
      ...(slug in officeTermsBySlug ? { terms: officeTermsBySlug[slug as keyof typeof officeTermsBySlug] } : {}),
      ...(slug in segmentDetailsBySlug
        ? { details: segmentDetailsBySlug[slug as keyof typeof segmentDetailsBySlug] }
        : {}),
      ...(wikidataId.startsWith('FT:')
        ? {
            source: 'futuretimeline.net',
            sourceUrl: 'https://www.futuretimeline.net/',
          }
        : {}),
    },
    wikidata_id: wikidataId,
  }
}

function nodesFromCatalog(catalog: CatalogRow[]): TimelineNode[] {
  const seen = new Set<string>()
  const nodes: TimelineNode[] = []
  for (const row of catalog) {
    const slug = row[0]
    if (seen.has(slug)) continue
    seen.add(slug)
    nodes.push(catalogRowToNode(...row))
  }
  return nodes
}

/** Client-side demo mesh (merged with API results; works offline). Filled after `loadDemoCatalog()`. */
export const DEMO_TIMELINE_NODES: TimelineNode[] = []

let catalogPromise: Promise<TimelineNode[]> | null = null
let catalogLoaded = false

export function isDemoCatalogLoaded(): boolean {
  return catalogLoaded
}

export function loadDemoCatalog(): Promise<TimelineNode[]> {
  if (!catalogPromise) {
    catalogPromise = import('./demo-catalog.json').then((mod) => {
      const nodes = nodesFromCatalog(mod.default as CatalogRow[])
      DEMO_TIMELINE_NODES.length = 0
      DEMO_TIMELINE_NODES.push(...nodes)
      catalogLoaded = true
      return DEMO_TIMELINE_NODES
    })
  }
  return catalogPromise
}

if (typeof window !== 'undefined') {
  void loadDemoCatalog()
}

export function demoNodesInViewport(viewport: ViewportBounds): TimelineNode[] {
  return DEMO_TIMELINE_NODES.filter((n) => nodeOverlapsViewport(n, viewport))
}

export function mergeWithDemoNodes(remote: TimelineNode[], viewport: ViewportBounds): TimelineNode[] {
  const seen = new Set(remote.map((n) => n.wikidata_id ?? n.id))
  const extras = demoNodesInViewport(viewport).filter((n) => !seen.has(n.wikidata_id ?? n.id))
  return extras.length ? [...remote, ...extras] : remote
}
