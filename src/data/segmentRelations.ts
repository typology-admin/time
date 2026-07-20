import type { TimelineNode } from './types/timeline'
import { lineageRelatedSlugs } from './evolutionLineage'
import { segmentDetailSlug } from './segmentDetails'

/** Catalog slug → related slugs (peers, influences, contemporaries). */
export const RELATED_SLUGS_BY_SLUG: Record<string, string[]> = {
  mozart: ['jc-bach', 'bach', 'haydn', 'beethoven', 'classical-music'],
  beethoven: ['mozart', 'haydn', 'bach', 'classical-music', 'romantic-music'],
  bach: ['mozart', 'handel', 'jc-bach', 'baroque-music', 'baroque'],
  'jc-bach': ['mozart', 'bach', 'haydn', 'classical-music'],
  haydn: ['mozart', 'beethoven', 'jc-bach', 'classical-music'],
  einstein: ['curie', 'bohr', 'relativity', 'newton'],
  churchill: ['ww2', 'uk-pm-churchill', 'ww1'],
  'us-pres-lincoln': ['american-civil', 'us-pres-washington'],
  ww1: [
    'germany-unified',
    'usa-founded',
    'uk-pm-churchill',
    'ottoman',
    'ww2',
    'interwar',
  ],
  ww2: [
    'ww1',
    'interwar',
    'uk-pm-churchill',
    'us-pres-fdr',
    'us-pres-truman',
    'us-pres-eisenhower',
    'stalin',
    'de-gaulle',
    'mao',
    'germany-unified',
    'usa-founded',
    'china-founded-prc',
    'cold-war',
  ],
  'cold-war': [
    'ww2',
    'stalin',
    'mao',
    'ussr-dissolved',
    'korean-war',
    'vietnam-war',
    'usa-founded',
    'china-founded-prc',
    'us-pres-eisenhower',
    'us-pres-kennedy',
    'us-pres-reagan',
  ],
  'american-civil': ['us-pres-lincoln', 'us-pres-washington', 'usa-founded'],
  napoleonic: ['napoleon', 'french-rev-start', 'waterloo-battle', 'holy-roman', 'prussia'],
  'hundred-years': ['joan-of-arc', 'isabella-castile', 'medieval'],
  'korean-war': ['cold-war', 'mao', 'china-founded-prc', 'usa-founded', 'us-pres-truman', 'us-pres-eisenhower'],
  'vietnam-war': ['cold-war', 'mao', 'china-founded-prc', 'usa-founded', 'us-pres-kennedy', 'us-pres-lbj', 'us-pres-nixon'],
  crusades: ['saladin', 'byzantine', 'ottoman'],
  'black-death': ['medieval', 'hundred-years'],
  kpg: ['dinosaurs', 'cretaceous', 'cenozoic'],
  'permian-triassic': ['permian', 'triassic'],
  roman: [
    'caesar',
    'augustus',
    'tiberius',
    'caligula',
    'claudius',
    'nero',
    'vespasian',
    'titus',
    'trajan',
    'hadrian',
    'marcus-aurelius',
    'commodus',
    'septimius-severus',
    'diocletian',
    'constantine',
    'theodosius',
    'honorius',
    'greece',
    'byzantine',
    'jesus',
  ],
  'rome-republic': [
    'caesar',
    'cicero',
    'pompey',
    'mark-antony',
    'scipio-africanus',
    'spartacus',
    'cleopatra',
    'greece',
    'roman',
  ],
  'holy-roman': [
    'charlemagne',
    'frederick-great',
    'habsburg',
    'prussia',
    'napoleon',
    'germany-unified',
    'de-chancellor-bismarck',
  ],
  impressionism: ['post-impression', 'monet', 'van-gogh'],
  'post-impression': ['impressionism', 'monet', 'van-gogh', 'baroque'],
  'van-gogh': ['monet', 'post-impression', 'impressionism', 'rembrandt'],
  'renaissance-art': ['renaissance-era', 'rembrandt', 'baroque'],
  'enlightenment-philosophy': ['enlightenment', 'voltaire', 'kant'],
  'silent-film': ['charlie-chaplin', 'buster-keaton', 'metropolis', 'hollywood'],
  hollywood: ['charlie-chaplin', 'hitchcock', 'golden-age-hollywood'],
  jesus: [
    'peter-apostle',
    'andrew-apostle',
    'james-zebedee',
    'john-apostle',
    'philip-apostle',
    'bartholomew-apostle',
    'matthew-apostle',
    'thomas-apostle',
    'james-alphaeus',
    'thaddaeus-apostle',
    'simon-zealot',
    'judas-iscariot',
    'paul-apostle',
    'mary-mother',
    'joseph-father',
    'john-baptist',
    'augustus',
    'tiberius',
    'pontius-pilate',
    'herod-great',
    'caesar',
    'roman',
  ],
  muhammad: ['abu-bakr', 'umar', 'byzantine-early', 'byzantine'],
  caesar: ['augustus', 'cleopatra', 'roman', 'jesus'],
  augustus: ['caesar', 'roman', 'jesus', 'tiberius'],
  buddha: ['confucius', 'alexander-g'],
  socrates: ['plato', 'aristotle', 'ancient-philosophy'],
  plato: ['socrates', 'aristotle', 'ancient-philosophy'],
  aristotle: ['plato', 'socrates', 'alexander-g'],
}

/** Min years of overlap between a person lifespan and a movement/era span. */
const MOVEMENT_PERSON_OVERLAP_YEARS = 8

function demoSlugFromNodeId(id: string): string | null {
  return id.startsWith('demo-') ? id.slice(5) : null
}

function anchorSlug(anchor: TimelineNode): string | null {
  return demoSlugFromNodeId(anchor.id) ?? segmentDetailSlug(anchor)
}

/** Curated related catalog slugs for an anchor (branch expansion). */
export function relatedSlugsForAnchor(anchor: TimelineNode): string[] {
  const slug = anchorSlug(anchor)
  const relatedSlugs = new Set<string>()
  if (slug && slug in RELATED_SLUGS_BY_SLUG) {
    for (const s of RELATED_SLUGS_BY_SLUG[slug]) relatedSlugs.add(s)
  }
  if (slug) {
    for (const s of lineageRelatedSlugs(slug)) relatedSlugs.add(s)
  }
  const meta = anchor.metadata?.relatedSlugs
  if (Array.isArray(meta)) {
    for (const s of meta) {
      if (typeof s === 'string') relatedSlugs.add(s)
    }
  }
  return [...relatedSlugs]
}

function overlapYears(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): number {
  const start = Math.max(aStart, bStart)
  const end = Math.min(aEnd, bEnd)
  return Math.max(0, end - start)
}

function facetMatchesMovement(
  anchorCategory: string,
  anchorFacet: unknown,
  nodeFacet: unknown,
): boolean {
  if (typeof anchorFacet === 'string' && anchorFacet === nodeFacet) return true
  if (typeof nodeFacet !== 'string') return false
  if (anchorCategory === 'film' && nodeFacet === 'film') return true
  if (anchorCategory === 'music' && nodeFacet === 'music') return true
  if (anchorCategory === 'literature' && nodeFacet === 'literature') return true
  if (anchorCategory === 'art' && nodeFacet === 'film') return false
  if (anchorCategory === 'art' && nodeFacet === 'music') return false
  return anchorCategory === nodeFacet
}

/** Match office/cultural facets to era region slugs (e.g. rome-republic ↔ roman-republic). */
function personMatchesEraRegion(anchor: TimelineNode, node: TimelineNode): boolean {
  if (node.entity_type !== 'person') return false
  const regionKey =
    (typeof anchor.metadata?.region === 'string' ? anchor.metadata.region : null) ??
    demoSlugFromNodeId(anchor.id)
  if (!regionKey) return false

  const facet = node.metadata?.facet
  if (typeof facet !== 'string') return false
  if (facet === regionKey) return true

  const regionAliases: Record<string, string[]> = {
    'rome-republic': ['roman-republic'],
    roman: ['roman-empire', 'classical-rome'],
    han: ['han-dynasty', 'classical-han'],
    ottoman: ['ottoman-sultanate', 'classical-ottoman'],
    'holy-roman': ['habsburg'],
  }
  return regionAliases[regionKey]?.includes(facet) ?? false
}

/** People & events whose spans overlap a movement/era and share its cultural lane. */
function autoRelatedForMovementOrEra(
  anchor: TimelineNode,
  nodes: TimelineNode[],
): Set<string> {
  const out = new Set<string>()
  if (anchor.entity_type !== 'movement' && anchor.entity_type !== 'era') return out

  const anchorCategory = String(anchor.metadata?.category ?? anchor.entity_type)
  const anchorFacet = anchor.metadata?.facet

  for (const node of nodes) {
    if (node.id === anchor.id) continue
    if (node.metadata?.isDetail === true) continue

    const overlap = overlapYears(
      anchor.time_start,
      anchor.time_end,
      node.time_start,
      node.time_end,
    )
    if (overlap <= 0) continue

    const nodeCategory = String(node.metadata?.category ?? node.entity_type)
    const nodeFacet = node.metadata?.facet

    if (node.entity_type === 'person') {
      if (overlap < MOVEMENT_PERSON_OVERLAP_YEARS) continue
      if (facetMatchesMovement(anchorCategory, anchorFacet, nodeFacet)) {
        out.add(node.id)
      }
      if (personMatchesEraRegion(anchor, node)) {
        out.add(node.id)
      }
      continue
    }

    if (node.entity_type === 'event' && nodeCategory === anchorCategory) {
      out.add(node.id)
      continue
    }

    if (node.entity_type === 'movement' && nodeCategory === anchorCategory && overlap >= 5) {
      out.add(node.id)
    }
  }

  return out
}

function idsForSlugs(slugs: Set<string>, nodes: TimelineNode[]): Set<string> {
  const out = new Set<string>()
  for (const node of nodes) {
    const nodeSlug = demoSlugFromNodeId(node.id)
    if (nodeSlug && slugs.has(nodeSlug)) out.add(node.id)
  }
  return out
}

/** Resolve related segment node ids visible in the current node list. */
export function relatedNodeIdsFor(
  anchor: TimelineNode | null,
  nodes: TimelineNode[],
): Set<string> {
  const out = new Set<string>()
  if (!anchor) return out

  const relatedSlugs = new Set(relatedSlugsForAnchor(anchor))

  for (const id of idsForSlugs(relatedSlugs, nodes)) out.add(id)
  for (const id of autoRelatedForMovementOrEra(anchor, nodes)) out.add(id)

  return out
}
