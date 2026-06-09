import type { LodTier } from './types/timeline'
import { segmentDetailSlug } from './segmentDetails'
import { DEMO_TIMELINE_NODES } from './demoNodes'
import { RELATED_SLUGS_BY_SLUG } from './segmentRelations'
import type { TimelineNode } from './types/timeline'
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

export interface SegmentTheme {
  id: string
  label: string
  /** Catalog slugs whose bars are emphasized when this theme is active. */
  slugs: string[]
}

export const SEGMENT_THEMES: SegmentTheme[] = [
  {
    id: 'classical-music',
    label: 'Classical music',
    slugs: [
      'bach',
      'jc-bach',
      'mozart',
      'beethoven',
      'haydn',
      'handel',
      'vivaldi',
      'baroque-music',
      'classical-music',
      'romantic-music',
    ],
  },
  {
    id: 'impressionism',
    label: 'Impressionism',
    slugs: ['impressionism', 'post-impression', 'van-gogh', 'monet', 'degas'],
  },
  {
    id: 'philosophy',
    label: 'Philosophy',
    slugs: [
      'ancient-philosophy',
      'enlightenment-philosophy',
      'existentialism',
      'stoicism',
      'scholasticism',
      'socrates',
      'plato',
      'aristotle',
    ],
  },
  {
    id: 'world-wars',
    label: 'World wars',
    slugs: ['ww1', 'ww2', 'interwar', 'churchill', 'uk-pm-churchill', 'us-pres-fdr'],
  },
  {
    id: 'us-presidents',
    label: 'US presidents',
    slugs: [
      'us-pres-washington',
      'us-pres-lincoln',
      'us-pres-fdr',
      'us-pres-kennedy',
      'us-pres-obama',
    ],
  },
  {
    id: 'science',
    label: 'Science & discovery',
    slugs: ['einstein', 'newton', 'darwin', 'curie', 'turing', 'relativity', 'dna-structure'],
  },
  {
    id: 'renaissance',
    label: 'Renaissance',
    slugs: ['renaissance-art', 'renaissance-era', 'rembrandt', 'leonardo', 'michelangelo'],
  },
  {
    id: 'silent-film',
    label: 'Silent film',
    slugs: [
      'silent-film',
      'charlie-chaplin',
      'buster-keaton',
      'metropolis',
      'hollywood',
      'golden-age-hollywood',
    ],
  },
]

function themeById(themeId: string | null): SegmentTheme | undefined {
  return SEGMENT_THEMES.find((t) => t.id === themeId)
}

/** Theme slugs plus one hop of curated relation slugs. */
export function allSlugsForTheme(themeId: string | null): string[] {
  const theme = themeById(themeId)
  if (!theme) return []
  const out = new Set(theme.slugs)
  for (const slug of theme.slugs) {
    for (const related of RELATED_SLUGS_BY_SLUG[slug] ?? []) out.add(related)
  }
  return [...out]
}

/** Demo/catalog anchor nodes to load relation expansions for a theme. */
export function anchorNodesForTheme(themeId: string | null): TimelineNode[] {
  const theme = themeById(themeId)
  if (!theme) return []
  const out: TimelineNode[] = []
  const seen = new Set<string>()
  for (const slug of theme.slugs) {
    const demo = DEMO_TIMELINE_NODES.find((n) => n.id === `demo-${slug}`)
    if (!demo || seen.has(demo.id)) continue
    seen.add(demo.id)
    out.push(demo)
  }
  return out
}

export function nodeIdsForTheme(
  themeId: string | null,
  nodes: { id: string; wikidata_id?: string | null; metadata?: Record<string, unknown> }[],
): Set<string> {
  const theme = themeById(themeId)
  if (!theme) return new Set()
  const slugSet = new Set(allSlugsForTheme(themeId))
  const ids = new Set<string>()
  for (const node of nodes) {
    const slug =
      segmentDetailSlug(node as Parameters<typeof segmentDetailSlug>[0]) ??
      (node.id.startsWith('demo-') ? node.id.slice(5) : null)
    if (slug && slugSet.has(slug)) ids.add(node.id)
  }
  return ids
}

export function timeRangeForTheme(themeId: string | null): { start: number; end: number } | null {
  const theme = themeById(themeId)
  if (!theme) return null
  const slugSet = new Set(allSlugsForTheme(themeId))
  let start = Infinity
  let end = -Infinity
  for (const row of catalog as CatalogRow[]) {
    if (!slugSet.has(row[0])) continue
    start = Math.min(start, row[3])
    end = Math.max(end, row[4])
  }
  if (!Number.isFinite(start)) return null
  return { start, end }
}

export function lodTiersForTheme(themeId: string | null): LodTier[] {
  const theme = themeById(themeId)
  if (!theme) return []
  const slugSet = new Set(allSlugsForTheme(themeId))
  const tiers = new Set<LodTier>()
  for (const row of catalog as CatalogRow[]) {
    if (slugSet.has(row[0])) tiers.add(row[5])
  }
  return [...tiers]
}
