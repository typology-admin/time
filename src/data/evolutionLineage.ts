/**
 * Directed evolutionary / deep-time succession edges (catalog slug → slug).
 * Used for opt-in SVG flow curves when a segment is selected or expanded.
 * Not a full phylogeny — curated demo lineages only.
 */

export type EvolutionLineageEdge = readonly [fromSlug: string, toSlug: string]

/** Parent / precursor → descendant / successor. */
export const EVOLUTION_LINEAGE_EDGES: readonly EvolutionLineageEdge[] = [
  // Hominin succession
  ['lucy-australopithecus', 'homo-erectus'],
  ['homo-erectus', 'neanderthals'],
  ['homo-erectus', 'homo-sapiens'],
  ['homo-sapiens', 'dog-domestication'],
  ['homo-sapiens', 'horse-domestication'],

  // Age of dinosaurs → named taxa
  ['triassic', 'dinosaur-era'],
  ['dinosaur-era', 'stegosaurus'],
  ['dinosaur-era', 'brachiosaurus'],
  ['dinosaur-era', 'diplodocus'],
  ['dinosaur-era', 'tyrannosaurus-rex'],
  ['dinosaur-era', 'triceratops'],
  ['dinosaur-era', 'velociraptor'],
  ['dinosaur-era', 'spinosaurus'],
  ['dinosaur-era', 'pteranodon'],
  ['dinosaur-era', 'kpg'],

  // Pleistocene megafauna
  ['pleistocene-megafauna', 'woolly-mammoth'],
  ['pleistocene-megafauna', 'saber-tooth'],
  ['pleistocene-megafauna', 'giant-ground-sloth'],
  ['pleistocene-megafauna', 'woolly-rhino'],
  ['pleistocene-megafauna', 'aurochs'],

  // Extinction / succession context
  ['permian', 'permian-triassic'],
  ['permian-triassic', 'triassic'],
  ['cretaceous', 'kpg'],
  ['kpg', 'paleogene'],
]

const neighborCache = new Map<string, string[]>()

function buildNeighborIndex(): Map<string, Set<string>> {
  const index = new Map<string, Set<string>>()
  const add = (a: string, b: string) => {
    let set = index.get(a)
    if (!set) {
      set = new Set()
      index.set(a, set)
    }
    set.add(b)
  }
  for (const [from, to] of EVOLUTION_LINEAGE_EDGES) {
    add(from, to)
    add(to, from)
  }
  return index
}

const NEIGHBORS = buildNeighborIndex()

/** Undirected neighbors for Expand related / highlight. */
export function lineageRelatedSlugs(slug: string): string[] {
  const cached = neighborCache.get(slug)
  if (cached) return cached
  const set = NEIGHBORS.get(slug)
  const list = set ? [...set] : []
  neighborCache.set(slug, list)
  return list
}

export function lineageEdgesForSlugs(focusSlugs: Iterable<string>): EvolutionLineageEdge[] {
  const focus = new Set(focusSlugs)
  if (focus.size === 0) return []
  return EVOLUTION_LINEAGE_EDGES.filter(([from, to]) => focus.has(from) || focus.has(to))
}

export function hasEvolutionLineage(slug: string): boolean {
  return NEIGHBORS.has(slug)
}
