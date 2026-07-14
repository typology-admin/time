import type { LodTier, TimelineNode } from '../data/types/timeline'

export interface TierFilterFacet {
  id: string
  label: string
}

export interface TierFilterOption {
  id: string
  label: string
  facets?: TierFilterFacet[]
}

export const TIER_FILTER_OPTIONS: Partial<Record<LodTier, TierFilterOption[]>> = {
  tier_5_human: [
    { id: 'person', label: 'Notable people' },
    {
      id: 'politics',
      label: 'Political figures',
      facets: [
        { id: 'europe', label: 'Europe' },
        { id: 'asia', label: 'Asia' },
        { id: 'americas', label: 'Americas' },
        { id: 'africa', label: 'Africa & Middle East' },
        { id: 'global', label: 'Global / other' },
      ],
    },
    {
      id: 'office',
      label: 'National leaders (lifetime)',
      facets: [
        { id: 'us-president', label: 'US presidents' },
        { id: 'de-chancellor', label: 'German chancellors' },
        { id: 'uk-pm', label: 'UK prime ministers' },
        { id: 'roman-republic', label: 'Roman Republic' },
        { id: 'roman-empire', label: 'Roman Empire' },
        { id: 'han-dynasty', label: 'Han dynasty' },
        { id: 'ottoman-sultanate', label: 'Ottoman sultans' },
        { id: 'france', label: 'France' },
        { id: 'china', label: 'China' },
        { id: 'india', label: 'Indian subcontinent' },
        { id: 'americas', label: 'Americas' },
        { id: 'africa-mideast', label: 'Africa & Middle East' },
      ],
    },
    { id: 'economics', label: 'Economics, business & tech' },
    {
      id: 'culture',
      label: 'Cultural figures',
      facets: [
        { id: 'film', label: 'Film & TV' },
        { id: 'music', label: 'Music' },
        { id: 'literature', label: 'Literature & art' },
        { id: 'design', label: 'Designers' },
        { id: 'classical-rome', label: 'Roman Republic & Empire' },
        { id: 'classical-han', label: 'Han dynasty' },
        { id: 'classical-ottoman', label: 'Ottoman Empire' },
        { id: 'europe', label: 'Europe' },
        { id: 'asia', label: 'Asia' },
        { id: 'americas', label: 'Americas' },
        { id: 'africa-mideast', label: 'Africa & Middle East' },
      ],
    },
    {
      id: 'awards',
      label: 'Award winners',
      facets: [
        { id: 'nobel', label: 'Nobel Prize' },
        { id: 'pulitzer', label: 'Pulitzer & literature prizes' },
        { id: 'oscars', label: 'Academy & major arts awards' },
      ],
    },
    {
      id: 'sports',
      label: 'Sports figures',
      facets: [
        { id: 'football', label: 'Football / soccer' },
        { id: 'basketball', label: 'Basketball' },
        { id: 'boxing', label: 'Boxing' },
        { id: 'chess', label: 'Chess' },
        { id: 'tennis', label: 'Tennis & athletics' },
      ],
    },
  ],
  tier_7_economy: [
    {
      id: 'macro',
      label: 'Economic eras',
      facets: [{ id: 'era-naming', label: 'Named macro periods' }],
    },
    { id: 'crisis', label: 'Crises & financial shocks' },
    { id: 'company', label: 'Companies & institutions' },
  ],
  tier_4_cultural: [
    { id: 'art', label: 'Art movements' },
    { id: 'design', label: 'Design & graphic' },
    {
      id: 'music',
      label: 'Music',
      facets: [
        { id: 'classical', label: 'Classical & early' },
        { id: 'modern', label: 'Modern & popular' },
      ],
    },
    {
      id: 'film',
      label: 'Film & cinema',
      facets: [
        { id: 'hollywood', label: 'Hollywood & US' },
        { id: 'europe', label: 'Europe' },
      ],
    },
    { id: 'theatre', label: 'Theatre' },
    { id: 'literature', label: 'Literature' },
  ],
  tier_3_era: [
    {
      id: 'history',
      label: 'Eras & civilizations',
      facets: [
        { id: 'ancient', label: 'Ancient' },
        { id: 'medieval', label: 'Medieval & early modern' },
        { id: 'modern', label: 'Modern' },
      ],
    },
    { id: 'geopolitics', label: 'Geopolitical events' },
    {
      id: 'region',
      label: 'States & empires',
      facets: [
        { id: 'europe', label: 'Europe' },
        { id: 'asia', label: 'Asia' },
        { id: 'americas', label: 'Americas' },
        { id: 'africa', label: 'Africa & Middle East' },
      ],
    },
  ],
  tier_6_science: [
    { id: 'philosophy', label: 'Philosophy' },
    { id: 'science', label: 'Science & technology' },
  ],
}

export type TierFilterState = Partial<Record<LodTier, Record<string, boolean>>>

const STORAGE_KEY = 'time-tier-filters'

export function filterKeysForTier(tier: LodTier): string[] {
  const opts = TIER_FILTER_OPTIONS[tier]
  if (!opts) return []
  const keys: string[] = []
  for (const o of opts) {
    keys.push(o.id)
    for (const f of o.facets ?? []) keys.push(`${o.id}:${f.id}`)
  }
  return keys
}

export function facetKeysForParent(tier: LodTier, parentId: string): string[] {
  const opt = TIER_FILTER_OPTIONS[tier]?.find((o) => o.id === parentId)
  return (opt?.facets ?? []).map((f) => `${parentId}:${f.id}`)
}

export function applyTierFilterToggle(
  prev: TierFilterState,
  tier: LodTier,
  filterId: string,
): TierFilterState {
  const tierState = { ...(prev[tier] ?? {}) }
  const nextVal = !(tierState[filterId] ?? true)
  tierState[filterId] = nextVal

  if (!filterId.includes(':')) {
    for (const facetKey of facetKeysForParent(tier, filterId)) {
      tierState[facetKey] = nextVal
    }
  }

  return { ...prev, [tier]: tierState }
}

/** Default-on filter keys per tier (everything else starts off). */
const DEFAULT_ENABLED_FILTERS: Partial<Record<LodTier, string[]>> = {
  tier_5_human: ['person'],
  tier_3_era: ['history', 'history:ancient', 'history:medieval', 'history:modern'],
  tier_4_cultural: ['art', 'literature'],
  tier_6_science: ['science'],
  tier_7_economy: ['macro', 'macro:era-naming'],
}

export function defaultTierFilters(): TierFilterState {
  const out: TierFilterState = {}
  for (const tier of Object.keys(TIER_FILTER_OPTIONS) as LodTier[]) {
    const enabled = new Set(DEFAULT_ENABLED_FILTERS[tier] ?? [])
    out[tier] = Object.fromEntries(
      filterKeysForTier(tier).map((k) => [k, enabled.size === 0 ? true : enabled.has(k)]),
    )
  }
  return out
}

export function readTierFilters(): TierFilterState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultTierFilters()
    const parsed = JSON.parse(raw) as TierFilterState
    const base = defaultTierFilters()
    for (const tier of Object.keys(base) as LodTier[]) {
      for (const key of filterKeysForTier(tier)) {
        if (typeof parsed[tier]?.[key] === 'boolean') {
          base[tier]![key] = parsed[tier]![key]
        }
      }
    }
    return base
  } catch {
    return defaultTierFilters()
  }
}

export function writeTierFilters(state: TierFilterState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* ignore */
  }
}

export function nodeCategory(node: TimelineNode): string {
  const raw = String(node.metadata?.category ?? node.entity_type)
  return raw.split(':')[0]
}

export function nodeFacet(node: TimelineNode): string | null {
  const facet = node.metadata?.facet
  if (typeof facet === 'string' && facet.length > 0) return facet
  return null
}

function nodeAward(node: TimelineNode): string | null {
  const award = node.metadata?.award
  if (typeof award === 'string' && award.length > 0) return award
  return null
}

function tierFilterEnabled(state: TierFilterState, tier: LodTier, filterId: string): boolean {
  return state[tier]?.[filterId] !== false
}

function categoryPasses(node: TimelineNode, state: TierFilterState, categoryId: string): boolean {
  const tier = node.lod_tier
  const facet = nodeFacet(node)
  if (!tierFilterEnabled(state, tier, categoryId)) return false
  if (!facet) return true
  const facetKey = `${categoryId}:${facet}`
  if (facetKey in (state[tier] ?? {})) return tierFilterEnabled(state, tier, facetKey)
  return true
}

function awardPasses(node: TimelineNode, state: TierFilterState): boolean {
  const tier = node.lod_tier
  const award = nodeAward(node)
  if (!award) return true
  if (!tierFilterEnabled(state, tier, 'awards')) return false
  const facetKey = `awards:${award}`
  if (facetKey in (state[tier] ?? {})) return tierFilterEnabled(state, tier, facetKey)
  return true
}

export function nodePassesTierFilters(node: TimelineNode, state: TierFilterState): boolean {
  const options = TIER_FILTER_OPTIONS[node.lod_tier]
  if (!options?.length) return true

  const cat = nodeCategory(node)
  const hasRegion = Boolean(node.metadata?.region)

  if (node.lod_tier === 'tier_3_era') {
    if (cat === 'geopolitics') return categoryPasses(node, state, 'geopolitics')
    if (hasRegion) return categoryPasses(node, state, 'region')
    if (cat === 'history') return categoryPasses(node, state, 'history')
    return true
  }

  if (node.lod_tier === 'tier_5_human') {
    const award = nodeAward(node)
    if (award && !awardPasses(node, state)) return false
    if (cat === 'awards') return categoryPasses(node, state, 'awards')
    if (cat === 'sports') return categoryPasses(node, state, 'sports')
    if (cat === 'culture') {
      const facet = nodeFacet(node)
      if (facet === 'design') {
        if (!tierFilterEnabled(state, node.lod_tier, 'culture')) return false
        if ('culture:design' in (state[node.lod_tier] ?? {})) {
          return tierFilterEnabled(state, node.lod_tier, 'culture:design')
        }
      }
    }
  }

  const known = new Set(filterKeysForTier(node.lod_tier).map((k) => k.split(':')[0]))
  if (!known.has(cat)) return true
  return categoryPasses(node, state, cat)
}

export function filterTimelineNodes(nodes: TimelineNode[], state: TierFilterState): TimelineNode[] {
  return nodes.filter((n) => {
    if (n.metadata?.isDetail === true) return true
    if (n.metadata?.isCollectionExpand === true) return true
    return nodePassesTierFilters(n, state)
  })
}

/** Keep filtered view but always include pinned nodes (e.g. active search selection). */
export function filterTimelineNodesWithPinned(
  nodes: TimelineNode[],
  state: TierFilterState,
  pinnedIds: readonly string[],
): TimelineNode[] {
  const filtered = filterTimelineNodes(nodes, state)
  if (pinnedIds.length === 0) return filtered
  const seen = new Set(filtered.map((n) => n.id))
  const pinned: TimelineNode[] = []
  for (const id of pinnedIds) {
    if (seen.has(id)) continue
    const node = nodes.find((n) => n.id === id)
    if (!node) continue
    pinned.push(node)
    seen.add(id)
  }
  return pinned.length ? [...filtered, ...pinned] : filtered
}
