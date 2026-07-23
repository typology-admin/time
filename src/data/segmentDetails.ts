import { fetchWikidataSegmentDetails } from './fetchWikidataDetails'
import segmentDetailsBySlug from './segment-details-by-slug.json'
import type { TimelineNode } from './types/timeline'

export type SegmentDetailKind =
  | 'location'
  | 'work'
  | 'family'
  | 'relationship'
  | 'event'
  | 'birth'
  | 'death'
  | 'marriage'
  | 'child'
  | 'award'
  | 'publication'

/** How the detail event's visible timespan was derived. */
export type SegmentDetailDateSource = 'point' | 'resolved' | 'parent-fallback'

export interface SegmentDetailEvent {
  id: string
  title: string
  time_start: number
  time_end: number
  kind: SegmentDetailKind
  /** Optional chapter / phase label (infographic-style subtitle). */
  subtitle?: string
  /** Wikidata Q-id of the related entity (for Wikipedia links & timeline cross-highlight). */
  relatedQid?: string
  /** Canonical label for the related entity when we can promote it to a first-class segment. */
  relatedTitle?: string
  /** Standalone timespan of the related entity itself (e.g. birth/death or inception/dissolution). */
  relatedTimeStart?: number
  relatedTimeEnd?: number
  relatedEntityType?: 'person' | 'entity'
  dateSource?: SegmentDetailDateSource
}

export interface UndatedDetailAnnotation {
  id: string
  title: string
  kind: SegmentDetailKind
  wikidataId: string | null
}

function parentSpanMargin(parent: Pick<TimelineNode, 'time_start' | 'time_end'>): number {
  return Math.max(1, (parent.time_end - parent.time_start) * 0.02)
}

function spansMatchParent(
  start: number,
  end: number,
  parent: Pick<TimelineNode, 'time_start' | 'time_end'>,
): boolean {
  const margin = parentSpanMargin(parent)
  return (
    Math.abs(start - parent.time_start) <= margin && Math.abs(end - parent.time_end) <= margin
  )
}

export function isPointDetailEvent(event: Pick<SegmentDetailEvent, 'time_start' | 'time_end'>): boolean {
  return Math.abs(event.time_end - event.time_start) < 0.5
}

export function detailDateSource(
  event: SegmentDetailEvent,
  parent: Pick<TimelineNode, 'time_start' | 'time_end'>,
): SegmentDetailDateSource {
  if (event.dateSource) return event.dateSource
  if (isPointDetailEvent(event)) return 'point'
  if (spansMatchParent(event.time_start, event.time_end, parent)) return 'parent-fallback'
  return 'resolved'
}

/** True when the event has a real point or interval, not a parent-clamped placeholder span. */
export function hasDefensibleDetailSpan(
  event: SegmentDetailEvent,
  parent: Pick<TimelineNode, 'time_start' | 'time_end'>,
): boolean {
  const source = detailDateSource(event, parent)
  if (source === 'parent-fallback') return false
  if (source === 'point') return true
  return !spansMatchParent(event.time_start, event.time_end, parent)
}

function promotionSpanForEvent(
  event: SegmentDetailEvent,
  parent: Pick<TimelineNode, 'time_start' | 'time_end'>,
): { time_start: number; time_end: number; title: string } | null {
  if (!event.relatedQid) return null
  // Works belong as dated sub-segments under the expanded parent, not cross-tier promotions.
  if (event.kind === 'work' || event.kind === 'publication' || event.kind === 'award') return null
  // Places without their own span stay as chips on the parent bar.
  if (event.kind === 'location' && detailDateSource(event, parent) === 'parent-fallback') return null
  const title = event.relatedTitle ?? event.title

  if (
    event.relatedEntityType === 'person' &&
    typeof event.relatedTimeStart === 'number' &&
    typeof event.relatedTimeEnd === 'number'
  ) {
    return {
      time_start: event.relatedTimeStart,
      time_end: event.relatedTimeEnd,
      title,
    }
  }

  if (
    typeof event.relatedTimeStart === 'number' &&
    typeof event.relatedTimeEnd === 'number' &&
    !spansMatchParent(event.relatedTimeStart, event.relatedTimeEnd, parent)
  ) {
    return {
      time_start: event.relatedTimeStart,
      time_end: event.relatedTimeEnd,
      title,
    }
  }

  if (hasDefensibleDetailSpan(event, parent) && !isPointDetailEvent(event)) {
    return {
      time_start: event.time_start,
      time_end: event.time_end,
      title,
    }
  }

  return null
}

export function isPromotableRelatedDetail(
  event: SegmentDetailEvent,
  parent: Pick<TimelineNode, 'time_start' | 'time_end'>,
): boolean {
  return promotionSpanForEvent(event, parent) != null
}

/** Canonical detail sets keyed by demo catalog slug. */
const DETAIL_BY_SLUG: Record<string, SegmentDetailEvent[]> = {
  mozart: [
    {
      id: 'salzburg-born',
      title: 'Born in Salzburg',
      subtitle: 'Origins',
      time_start: 1756,
      time_end: 1756,
      kind: 'birth',
    },
    {
      id: 'europe-tours',
      title: 'Child prodigy tours',
      subtitle: 'Across Europe',
      time_start: 1762,
      time_end: 1773,
      kind: 'location',
    },
    {
      id: 'salzburg-court',
      title: 'Court musician, Salzburg',
      subtitle: 'Salzburg years',
      time_start: 1773,
      time_end: 1777,
      kind: 'event',
    },
    {
      id: 'vienna-move',
      title: 'Left Salzburg for Vienna',
      subtitle: 'Vienna years',
      time_start: 1781,
      time_end: 1781,
      kind: 'location',
    },
    {
      id: 'vienna',
      title: 'Lived in Vienna',
      subtitle: 'Vienna years',
      time_start: 1781,
      time_end: 1791,
      kind: 'location',
    },
    {
      id: 'constanze',
      title: 'Married Constanze Weber',
      time_start: 1782,
      time_end: 1782,
      kind: 'marriage',
      relatedTitle: 'Constanze Weber',
    },
    {
      id: 'figaro',
      title: 'Le nozze di Figaro',
      subtitle: 'Premiere',
      time_start: 1786,
      time_end: 1786,
      kind: 'publication',
    },
    {
      id: 'don-giovanni',
      title: 'Don Giovanni',
      subtitle: 'Premiere',
      time_start: 1787,
      time_end: 1787,
      kind: 'publication',
    },
    {
      id: 'zauberflote',
      title: 'Die Zauberflöte',
      subtitle: 'Premiere',
      time_start: 1791,
      time_end: 1791,
      kind: 'publication',
    },
    {
      id: 'requiem',
      title: 'Requiem (unfinished)',
      time_start: 1791,
      time_end: 1791,
      kind: 'work',
    },
    {
      id: 'leopold',
      title: 'Father Leopold (teacher)',
      time_start: 1756,
      time_end: 1787,
      kind: 'family',
    },
    {
      id: 'nannerl',
      title: 'Sister Nannerl',
      time_start: 1756,
      time_end: 1791,
      kind: 'family',
    },
    {
      id: 'death',
      title: 'Died in Vienna',
      time_start: 1791,
      time_end: 1791,
      kind: 'death',
    },
  ],
  roman: [
    {
      id: 'augustus',
      title: 'Augustus — first emperor',
      time_start: -27,
      time_end: -27,
      kind: 'event',
    },
    {
      id: 'pax-romana',
      title: 'Pax Romana (peak under Trajan)',
      time_start: 27,
      time_end: 96,
      kind: 'event',
    },
    {
      id: 'hadrian-wall',
      title: "Hadrian's Wall built",
      time_start: 122,
      time_end: 122,
      kind: 'event',
    },
    { id: 'rome-capital', title: 'Capital at Rome', time_start: -27, time_end: 330, kind: 'location' },
    {
      id: 'constantinople',
      title: 'New capital: Constantinople',
      time_start: 330,
      time_end: 330,
      kind: 'location',
    },
    {
      id: 'tetrarchy',
      title: 'Empire divided (Tetrarchy)',
      time_start: 285,
      time_end: 285,
      kind: 'event',
    },
    {
      id: 'fall-west',
      title: 'Fall of Western Roman Empire',
      time_start: 476,
      time_end: 476,
      kind: 'event',
    },
  ],
  beethoven: [
    { id: 'bonn', title: 'Born in Bonn', time_start: 1770, time_end: 1770, kind: 'location' },
    { id: 'vienna', title: 'Settled in Vienna', time_start: 1792, time_end: 1827, kind: 'location' },
    {
      id: 'eroica',
      title: 'Symphony No. 3 “Eroica”',
      time_start: 1805,
      time_end: 1805,
      kind: 'work',
    },
    {
      id: 'fifth',
      title: 'Symphony No. 5',
      time_start: 1808,
      time_end: 1808,
      kind: 'work',
    },
    {
      id: 'ninth',
      title: 'Symphony No. 9 “Choral”',
      time_start: 1824,
      time_end: 1824,
      kind: 'work',
    },
    {
      id: 'deafness',
      title: 'Increasing deafness',
      time_start: 1798,
      time_end: 1824,
      kind: 'event',
    },
    { id: 'nephew', title: 'Guardianship of nephew Karl', time_start: 1815, time_end: 1827, kind: 'family' },
  ],
  einstein: [
    {
      id: 'ulm',
      title: 'Born in Ulm',
      subtitle: 'Origins',
      time_start: 1879,
      time_end: 1879,
      kind: 'birth',
    },
    {
      id: 'mileva',
      title: 'Married Mileva Marić',
      time_start: 1903,
      time_end: 1903,
      kind: 'marriage',
      relatedTitle: 'Mileva Marić',
    },
    {
      id: 'special-relativity',
      title: 'Special relativity',
      subtitle: 'Annus Mirabilis',
      time_start: 1905,
      time_end: 1905,
      kind: 'publication',
    },
    {
      id: 'general-relativity',
      title: 'General relativity',
      subtitle: 'Published',
      time_start: 1915,
      time_end: 1915,
      kind: 'publication',
    },
    {
      id: 'elsa',
      title: 'Married Elsa Löwenthal',
      time_start: 1919,
      time_end: 1919,
      kind: 'marriage',
      relatedTitle: 'Elsa Löwenthal',
    },
    {
      id: 'nobel',
      title: 'Nobel Prize',
      subtitle: 'Photoelectric effect',
      time_start: 1921,
      time_end: 1921,
      kind: 'award',
    },
    {
      id: 'princeton',
      title: 'Institute for Advanced Study',
      subtitle: 'Princeton years',
      time_start: 1933,
      time_end: 1955,
      kind: 'location',
    },
  ],
  shakespeare: [
    {
      id: 'elizabeth-reign',
      title: 'England under Elizabeth I',
      time_start: 1558,
      time_end: 1603,
      kind: 'event',
    },
    {
      id: 'globe',
      title: 'Globe Theatre (London)',
      time_start: 1599,
      time_end: 1613,
      kind: 'location',
    },
    {
      id: 'james-reign',
      title: 'England & Scotland under James I',
      time_start: 1603,
      time_end: 1625,
      kind: 'event',
    },
    {
      id: 'hamlet',
      title: 'Hamlet (approx. first performance)',
      time_start: 1600,
      time_end: 1601,
      kind: 'work',
    },
  ],
  napoleon: [
    { id: 'corsica', title: 'Born in Corsica', time_start: 1769, time_end: 1769, kind: 'location' },
    { id: 'paris', title: 'Power base in Paris', time_start: 1799, time_end: 1815, kind: 'location' },
    {
      id: 'coup',
      title: 'Coup of 18 Brumaire — First Consul',
      time_start: 1799,
      time_end: 1799,
      kind: 'event',
    },
    {
      id: 'emperor',
      title: 'Crowned Emperor of the French',
      time_start: 1804,
      time_end: 1804,
      kind: 'event',
    },
    {
      id: 'josephine',
      title: 'Married Joséphine de Beauharnais',
      time_start: 1796,
      time_end: 1810,
      kind: 'relationship',
    },
    {
      id: 'waterloo',
      title: 'Defeated at Waterloo',
      time_start: 1815,
      time_end: 1815,
      kind: 'event',
    },
    { id: 'st-helena', title: 'Exile on Saint Helena', time_start: 1815, time_end: 1821, kind: 'location' },
  ],
  churchill: [
    {
      id: 'blenheim-born',
      title: 'Born at Blenheim Palace',
      time_start: 1874,
      time_end: 1874,
      kind: 'location',
    },
    {
      id: 'sandhurst',
      title: 'Royal Military College, Sandhurst',
      time_start: 1894,
      time_end: 1895,
      kind: 'location',
    },
    {
      id: 'boer-war',
      title: 'Boer War correspondent & soldier',
      time_start: 1899,
      time_end: 1900,
      kind: 'event',
    },
    {
      id: 'clementine',
      title: 'Married Clementine Hozier',
      time_start: 1908,
      time_end: 1908,
      kind: 'relationship',
    },
    {
      id: 'ww1-lord',
      title: 'First Lord of the Admiralty (WWI)',
      time_start: 1911,
      time_end: 1915,
      kind: 'event',
    },
    {
      id: 'ww2-pm',
      title: 'Prime Minister — WWII leadership',
      time_start: 1940,
      time_end: 1945,
      kind: 'event',
    },
    {
      id: 'finest-hour',
      title: '“Finest Hour” speech',
      time_start: 1940,
      time_end: 1940,
      kind: 'work',
    },
    {
      id: 'iron-curtain',
      title: '“Iron Curtain” speech',
      time_start: 1946,
      time_end: 1946,
      kind: 'work',
    },
    {
      id: 'nobel-lit',
      title: 'Nobel Prize in Literature',
      time_start: 1953,
      time_end: 1953,
      kind: 'event',
    },
    {
      id: 'father-randolph',
      title: 'Father Lord Randolph Churchill',
      time_start: 1874,
      time_end: 1895,
      kind: 'family',
    },
    {
      id: 'london-death',
      title: 'Died in London',
      time_start: 1965,
      time_end: 1965,
      kind: 'location',
    },
  ],
}

/** Wikidata Q-id → catalog slug (matches demo-catalog / seed). */
const WIKIDATA_TO_SLUG: Record<string, string> = {
  Q254: 'mozart',
  Q2277: 'roman',
  Q255: 'beethoven',
  Q937: 'einstein',
  Q517: 'napoleon',
  Q692: 'shakespeare',
  Q8102: 'churchill',
  Q4692: 'renaissance-art',
  Q40415: 'impressionism',
  Q40416: 'post-impression',
  Q5580: 'van-gogh',
  Q42944: 'cubism',
  Q42945: 'surrealism',
  Q37068: 'romantic',
  Q5131: 'ancient-philosophy',
  Q8974: 'enlightenment-philosophy',
  Q8366: 'existentialism',
  Q48235: 'stoicism',
  Q7332: 'scholasticism',
  Q12564: 'enlightenment',
  Q361: 'ww1',
  Q362: 'ww2',
  Q8683: 'cold-war',
  Q2269: 'industrial',
  Q11772: 'greece',
  Q12554: 'medieval',
  Q8368: 'harlem-renaissance',
  Q188539: 'jazz',
  Q8361: 'baroque-music',
  Q8362: 'classical-music',
  Q37853: 'baroque',
}

type OfficeTermMeta = { start: number; end: number; label?: string; title?: string }
type CuratedDetailMeta = {
  id?: string
  start?: number
  end?: number
  time_start?: number
  time_end?: number
  label?: string
  title?: string
  kind?: string
}

const DETAIL_KINDS = new Set<SegmentDetailKind>([
  'location',
  'work',
  'family',
  'relationship',
  'event',
  'birth',
  'death',
  'marriage',
  'child',
  'award',
  'publication',
])

function normalizeCuratedDetails(raw: unknown): SegmentDetailEvent[] {
  if (!Array.isArray(raw)) return []
  const events: SegmentDetailEvent[] = []
  raw.forEach((entry, index) => {
    if (entry == null || typeof entry !== 'object') return
    const row = entry as CuratedDetailMeta & { id?: string }
    const start = row.time_start ?? row.start
    const end = row.time_end ?? row.end
    if (typeof start !== 'number' || typeof end !== 'number') return
    const label = row.title ?? row.label
    const kindRaw = row.kind
    const kind: SegmentDetailKind =
      typeof kindRaw === 'string' && DETAIL_KINDS.has(kindRaw as SegmentDetailKind)
        ? (kindRaw as SegmentDetailKind)
        : 'event'
    events.push({
      id: typeof row.id === 'string' ? row.id : `detail-${index}`,
      title: typeof label === 'string' && label.length > 0 ? label : 'Notable event',
      time_start: start,
      time_end: end,
      kind,
    })
  })
  return events
}

function curatedDetailsForSlug(slug: string): SegmentDetailEvent[] {
  const fromFile = (segmentDetailsBySlug as Record<string, unknown>)[slug]
  const normalized = normalizeCuratedDetails(fromFile)
  if (normalized.length > 0) return normalized
  return DETAIL_BY_SLUG[slug] ?? []
}

/** Resolve catalog slug for API UUID nodes, demo nodes, or legacy demo-* ids. */
export function segmentDetailSlug(node: TimelineNode): string | null {
  if (node.id.startsWith('demo-')) return node.id.slice(5)
  if (node.wikidata_id) {
    const base = node.wikidata_id.replace(/b$/i, '')
    if (base in WIKIDATA_TO_SLUG) return WIKIDATA_TO_SLUG[base]
  }
  return null
}

export function getStaticSegmentDetails(node: TimelineNode): SegmentDetailEvent[] {
  const slug = segmentDetailSlug(node)
  return slug ? curatedDetailsForSlug(slug) : []
}

function isWikidataQid(id: string | null): boolean {
  return id != null && /^Q\d+/i.test(id)
}

function termsFromMetadata(node: TimelineNode): SegmentDetailEvent[] {
  const raw = node.metadata?.terms
  if (!Array.isArray(raw)) return []
  const events: SegmentDetailEvent[] = []
  raw.forEach((entry, index) => {
    if (entry == null || typeof entry !== 'object') return
    const term = entry as OfficeTermMeta
    const start = term.start
    const end = term.end
    if (typeof start !== 'number' || typeof end !== 'number') return
    const label = term.label ?? term.title
    events.push({
      id: `term-${index}`,
      title: typeof label === 'string' && label.length > 0 ? label : 'Term in office',
      time_start: start,
      time_end: end,
      kind: 'event',
    })
  })
  return events
}

function detailsFromMetadata(node: TimelineNode): SegmentDetailEvent[] {
  return normalizeCuratedDetails(node.metadata?.details)
}

function fallbackDetails(node: TimelineNode): SegmentDetailEvent[] {
  const span = Math.abs(node.time_end - node.time_start)
  if (span < 0.5) {
    return [
      {
        id: 'main',
        title: node.title,
        time_start: node.time_start,
        time_end: node.time_end,
        kind: 'event',
      },
    ]
  }
  return [
    {
      id: 'start',
      title: `Start: ${node.title}`,
      time_start: node.time_start,
      time_end: node.time_start,
      kind: 'event',
    },
    {
      id: 'end',
      title: `End: ${node.title}`,
      time_start: node.time_end,
      time_end: node.time_end,
      kind: 'event',
    },
  ]
}

/** Load sub-events: static catalog → Wikidata → minimal fallback. */
export async function loadSegmentDetails(node: TimelineNode): Promise<SegmentDetailEvent[]> {
  if (node.metadata?.isDetail === true) return []

  const termDetails = termsFromMetadata(node)
  if (termDetails.length > 0) return termDetails

  const metaDetails = detailsFromMetadata(node)
  if (metaDetails.length > 0) return metaDetails

  const staticDetails = getStaticSegmentDetails(node)
  if (staticDetails.length > 0) return staticDetails

  if (isWikidataQid(node.wikidata_id)) {
    const fetched = await fetchWikidataSegmentDetails(node.wikidata_id!, node)
    if (fetched.length > 0) return fetched
  }

  return fallbackDetails(node)
}

/** @deprecated Use loadSegmentDetails — expand is always allowed for main segments. */
export function hasSegmentDetails(node: TimelineNode): boolean {
  return node.metadata?.isDetail !== true
}

export function getSegmentDetails(node: TimelineNode): SegmentDetailEvent[] {
  return getStaticSegmentDetails(node)
}

/** Parent id for a main segment or one of its detail children. */
export function segmentParentId(node: TimelineNode): string {
  const parent = node.metadata?.parentId
  return typeof parent === 'string' ? parent : node.id
}

function relatedTierForEvent(parent: TimelineNode, event: SegmentDetailEvent): TimelineNode['lod_tier'] {
  if (event.relatedEntityType === 'person') return 'tier_5_human'
  if (event.kind === 'work' || event.kind === 'publication' || event.kind === 'award') {
    return parent.lod_tier === 'tier_5_human' ? 'tier_4_cultural' : parent.lod_tier
  }
  if (event.kind === 'location') return 'tier_3_era'
  if (
    event.kind === 'family' ||
    event.kind === 'marriage' ||
    event.kind === 'child' ||
    event.kind === 'birth' ||
    event.kind === 'death'
  ) {
    return 'tier_5_human'
  }
  if (event.relatedEntityType === 'entity' && parent.lod_tier === 'tier_5_human') {
    return 'tier_4_cultural'
  }
  if (parent.lod_tier === 'tier_5_human') return 'tier_4_cultural'
  return parent.lod_tier
}

export function promotedRelatedNodesForParent(
  parent: TimelineNode,
  events: SegmentDetailEvent[],
  existingNodes: TimelineNode[] = [],
): TimelineNode[] {
  const existingQids = new Set(
    existingNodes
      .map((node) => node.wikidata_id?.match(/^(Q\d+)/i)?.[1]?.toUpperCase() ?? null)
      .filter((qid): qid is string => Boolean(qid)),
  )
  const seenPromoted = new Set<string>()
  const targets = events
    .map((event) => {
      const span = promotionSpanForEvent(event, parent)
      if (!span || !event.relatedQid) return null
      return { event, span }
    })
    .filter((entry): entry is { event: SegmentDetailEvent; span: { time_start: number; time_end: number; title: string } } =>
      entry != null,
    )

  return targets
    .map(({ event, span }) => ({
      id: `${parent.id}--promoted-${event.id}`,
      mesh_source: 'global' as const,
      owner_id: null,
      entity_type: event.relatedEntityType === 'person' ? 'person' : 'entity',
      title: span.title,
      time_start: span.time_start,
      time_end: span.time_end,
      lod_tier: relatedTierForEvent(parent, event),
      metadata: {
        category: event.relatedEntityType === 'person' ? 'person' : event.kind,
        detailKind: event.kind,
        isDetail: false,
        isPromotedRelated: true,
        relationLabel: event.title,
        expansionSourceId: parent.id,
        expansionSourceQid: parent.wikidata_id,
        demo: false,
      },
      wikidata_id: event.relatedQid ?? null,
    }))
    .filter((node) => {
      const qid = node.wikidata_id?.match(/^(Q\d+)/i)?.[1]?.toUpperCase() ?? null
      if (!qid) return true
      if (existingQids.has(qid) || seenPromoted.has(qid)) return false
      seenPromoted.add(qid)
      return true
    })
}

export function detailNodesForParent(
  parent: TimelineNode,
  events: SegmentDetailEvent[] = getStaticSegmentDetails(parent),
): TimelineNode[] {
  const remaining = events.filter(
    (d) => !isPromotableRelatedDetail(d, parent) && hasDefensibleDetailSpan(d, parent),
  )
  return remaining.map((d) => {
    const usePublicationYear =
      (d.kind === 'work' || d.kind === 'publication') &&
      typeof d.relatedTimeStart === 'number' &&
      typeof d.relatedTimeEnd === 'number' &&
      !spansMatchParent(d.relatedTimeStart, d.relatedTimeEnd, parent)
    const time_start = usePublicationYear ? d.relatedTimeStart! : d.time_start
    const time_end = usePublicationYear ? d.relatedTimeEnd! : d.time_end
    // Drop details that still land outside the parent lifespan (bad static / legacy data).
    const margin = parentSpanMargin(parent)
    if (time_end < parent.time_start - margin || time_start > parent.time_end + margin) {
      return null
    }
    const title =
      (d.kind === 'work' || d.kind === 'publication') && d.relatedTitle
        ? d.relatedTitle
        : d.title
    return {
      id: `${parent.id}--detail-${d.id}`,
      mesh_source: 'global' as const,
      owner_id: null,
      entity_type: 'detail',
      title,
      time_start,
      time_end,
      lod_tier: parent.lod_tier,
      metadata: {
        category: d.kind,
        detailKind: d.kind,
        detailSubtitle: d.subtitle,
        parentId: parent.id,
        isDetail: true,
        dateSource: detailDateSource(d, parent),
      },
      wikidata_id: d.relatedQid ?? null,
    }
  }).filter((node): node is NonNullable<typeof node> => node != null)
}

export function undatedDetailAnnotationsForParent(
  parent: TimelineNode,
  events: SegmentDetailEvent[] = getStaticSegmentDetails(parent),
): UndatedDetailAnnotation[] {
  return events
    .filter((d) => !isPromotableRelatedDetail(d, parent) && !hasDefensibleDetailSpan(d, parent))
    .map((d) => ({
      id: d.id,
      title: d.title,
      kind: d.kind,
      wikidataId: d.relatedQid ?? null,
    }))
}

const KIND_PREFIX: Record<SegmentDetailKind, string> = {
  location: '',
  work: '',
  family: '',
  relationship: '',
  event: '',
  birth: '',
  death: '',
  marriage: '',
  child: '',
  award: '',
  publication: '',
}

/** Kinds shown in the expanded “Key highlights” strip (infographic-style). */
export const HIGHLIGHT_DETAIL_KINDS = new Set<SegmentDetailKind>([
  'birth',
  'death',
  'marriage',
  'child',
  'award',
  'publication',
  'work',
  'event',
  'location',
  'family',
  'relationship',
])

export function detailKindPrefix(kind: SegmentDetailKind): string {
  return KIND_PREFIX[kind] ?? ''
}

export function detailLabelPrefix(node: TimelineNode): string {
  const kind = node.metadata?.detailKind
  if (typeof kind === 'string' && kind in KIND_PREFIX) {
    return KIND_PREFIX[kind as SegmentDetailKind]
  }
  return ''
}

export function isHighlightDetailKind(kind: SegmentDetailKind): boolean {
  return HIGHLIGHT_DETAIL_KINDS.has(kind)
}
