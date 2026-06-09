import { fetchWikidataSegmentDetails } from './fetchWikidataDetails'
import segmentDetailsBySlug from './segment-details-by-slug.json'
import type { TimelineNode } from './types/timeline'

export type SegmentDetailKind = 'location' | 'work' | 'family' | 'relationship' | 'event'

export interface SegmentDetailEvent {
  id: string
  title: string
  time_start: number
  time_end: number
  kind: SegmentDetailKind
  /** Wikidata Q-id of the related entity (for Wikipedia links & timeline cross-highlight). */
  relatedQid?: string
}

/** Canonical detail sets keyed by demo catalog slug. */
const DETAIL_BY_SLUG: Record<string, SegmentDetailEvent[]> = {
  mozart: [
    { id: 'salzburg-born', title: 'Born in Salzburg', time_start: 1756, time_end: 1756, kind: 'location' },
    {
      id: 'europe-tours',
      title: 'Child prodigy tours (Europe)',
      time_start: 1762,
      time_end: 1773,
      kind: 'location',
    },
    { id: 'vienna', title: 'Lived in Vienna', time_start: 1781, time_end: 1791, kind: 'location' },
    {
      id: 'salzburg-court',
      title: 'Court musician, Salzburg',
      time_start: 1773,
      time_end: 1777,
      kind: 'event',
    },
    { id: 'vienna-move', title: 'Left Salzburg for Vienna', time_start: 1781, time_end: 1781, kind: 'event' },
    {
      id: 'figaro',
      title: 'Le nozze di Figaro',
      time_start: 1786,
      time_end: 1786,
      kind: 'work',
    },
    {
      id: 'don-giovanni',
      title: 'Don Giovanni',
      time_start: 1787,
      time_end: 1787,
      kind: 'work',
    },
    {
      id: 'zauberflote',
      title: 'Die Zauberflöte',
      time_start: 1791,
      time_end: 1791,
      kind: 'work',
    },
    {
      id: 'requiem',
      title: 'Requiem (unfinished)',
      time_start: 1791,
      time_end: 1791,
      kind: 'work',
    },
    { id: 'leopold', title: 'Father Leopold (teacher)', time_start: 1756, time_end: 1787, kind: 'family' },
    { id: 'nannerl', title: 'Sister Nannerl', time_start: 1756, time_end: 1791, kind: 'family' },
    {
      id: 'constanze',
      title: 'Married Constanze Weber',
      time_start: 1782,
      time_end: 1782,
      kind: 'relationship',
    },
    { id: 'death', title: 'Died in Vienna', time_start: 1791, time_end: 1791, kind: 'event' },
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
    { id: 'ulm', title: 'Born in Ulm', time_start: 1879, time_end: 1879, kind: 'location' },
    { id: 'princeton', title: 'Institute for Advanced Study, Princeton', time_start: 1933, time_end: 1955, kind: 'location' },
    {
      id: 'special-relativity',
      title: 'Special relativity published',
      time_start: 1905,
      time_end: 1905,
      kind: 'work',
    },
    {
      id: 'general-relativity',
      title: 'General relativity published',
      time_start: 1915,
      time_end: 1915,
      kind: 'work',
    },
    { id: 'nobel', title: 'Nobel Prize (photoelectric effect)', time_start: 1921, time_end: 1921, kind: 'event' },
    {
      id: 'mileva',
      title: 'Married Mileva Marić',
      time_start: 1903,
      time_end: 1919,
      kind: 'relationship',
    },
    {
      id: 'elsa',
      title: 'Married Elsa Löwenthal',
      time_start: 1919,
      time_end: 1936,
      kind: 'relationship',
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

export function detailNodesForParent(
  parent: TimelineNode,
  events: SegmentDetailEvent[] = getStaticSegmentDetails(parent),
): TimelineNode[] {
  return events.map((d) => ({
    id: `${parent.id}--detail-${d.id}`,
    mesh_source: 'global' as const,
    owner_id: null,
    entity_type: 'detail',
    title: d.title,
    time_start: d.time_start,
    time_end: d.time_end,
    lod_tier: parent.lod_tier,
    metadata: {
      category: d.kind,
      detailKind: d.kind,
      parentId: parent.id,
      isDetail: true,
    },
    wikidata_id: d.relatedQid ?? null,
  }))
}

const KIND_PREFIX: Record<SegmentDetailKind, string> = {
  location: '⌖ ',
  work: '♪ ',
  family: '◦ ',
  relationship: '♥ ',
  event: '• ',
}

export function detailLabelPrefix(node: TimelineNode): string {
  const kind = node.metadata?.detailKind
  if (typeof kind === 'string' && kind in KIND_PREFIX) {
    return KIND_PREFIX[kind as SegmentDetailKind]
  }
  return ''
}
