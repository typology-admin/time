import type { SegmentDetailEvent, SegmentDetailKind } from './segmentDetails'

const WIKIDATA_API = 'https://www.wikidata.org/w/api.php'

interface PropertySpec {
  pid: string
  kind: SegmentDetailKind
  title: (label: string) => string
  mode: 'time' | 'entity' | 'entity-range'
}

const PROPERTY_SPECS: PropertySpec[] = [
  { pid: 'P569', kind: 'event', title: () => 'Born', mode: 'time' },
  { pid: 'P570', kind: 'event', title: () => 'Died', mode: 'time' },
  { pid: 'P19', kind: 'location', title: (l) => `Born in ${l}`, mode: 'entity' },
  { pid: 'P20', kind: 'location', title: (l) => `Died in ${l}`, mode: 'entity' },
  { pid: 'P937', kind: 'location', title: (l) => `Worked in ${l}`, mode: 'entity-range' },
  { pid: 'P26', kind: 'relationship', title: (l) => `Spouse: ${l}`, mode: 'entity' },
  { pid: 'P22', kind: 'family', title: (l) => `Father: ${l}`, mode: 'entity' },
  { pid: 'P25', kind: 'family', title: (l) => `Mother: ${l}`, mode: 'entity' },
  { pid: 'P40', kind: 'family', title: (l) => `Child: ${l}`, mode: 'entity' },
  { pid: 'P800', kind: 'work', title: (l) => l, mode: 'entity' },
  { pid: 'P39', kind: 'event', title: (l) => l, mode: 'entity-range' },
  { pid: 'P793', kind: 'event', title: (l) => l, mode: 'entity-range' },
  { pid: 'P112', kind: 'event', title: (l) => `Founded by ${l}`, mode: 'entity' },
  { pid: 'P571', kind: 'event', title: () => 'Inception', mode: 'time' },
  { pid: 'P576', kind: 'event', title: () => 'Dissolved', mode: 'time' },
]

type WikidataClaim = {
  mainsnak: {
    snaktype?: string
    datavalue?: { type?: string; value?: { time?: string; 'numeric-id'?: number } }
  }
  qualifiers?: Record<string, Array<{ datavalue?: { type?: string; value?: { time?: string } } }>>
}

type WikidataEntity = {
  claims?: Record<string, WikidataClaim[]>
  labels?: { en?: { value: string } }
}

function normalizeQid(wikidataId: string): string | null {
  const match = wikidataId.match(/^(Q\d+)/i)
  return match ? match[1].toUpperCase() : null
}

export function parseWikidataYear(time: string): number | null {
  const match = time.match(/^([+-])(\d+)-/)
  if (!match) return null
  const year = Number.parseInt(match[2], 10)
  if (!Number.isFinite(year)) return null
  return match[1] === '-' ? -year : year
}

function entityQidFromSnak(snak: WikidataClaim['mainsnak']): string | null {
  if (snak.datavalue?.type !== 'wikibase-entityid') return null
  const id = snak.datavalue.value?.['numeric-id']
  return id != null ? `Q${id}` : null
}

function qualifierYear(claim: WikidataClaim, pid: string): number | null {
  const qual = claim.qualifiers?.[pid]?.[0]
  if (!qual?.datavalue || qual.datavalue.type !== 'time') return null
  return parseWikidataYear(String(qual.datavalue.value?.time ?? ''))
}

async function wikidataGetEntities(ids: string[]): Promise<Record<string, WikidataEntity>> {
  if (ids.length === 0) return {}

  const url = new URL(WIKIDATA_API)
  url.searchParams.set('action', 'wbgetentities')
  url.searchParams.set('ids', ids.join('|'))
  url.searchParams.set('format', 'json')
  url.searchParams.set('props', 'claims|labels')
  url.searchParams.set('languages', 'en')
  url.searchParams.set('origin', '*')

  const res = await fetch(url.toString(), { headers: { Accept: 'application/json' } })
  if (!res.ok) return {}
  const json = (await res.json()) as { entities?: Record<string, WikidataEntity> }
  return json.entities ?? {}
}

function labelFor(entities: Record<string, WikidataEntity>, qid: string): string {
  return entities[qid]?.labels?.en?.value ?? qid
}

function inParentSpan(year: number, start: number, end: number): boolean {
  const margin = Math.max(5, (end - start) * 0.05)
  return year >= start - margin && year <= end + margin
}

function clampRange(start: number, end: number, parentStart: number, parentEnd: number): [number, number] {
  const s = Math.max(parentStart, Math.min(start, parentEnd))
  const e = Math.max(s, Math.min(end, parentEnd))
  return [s, e]
}

export async function fetchWikidataSegmentDetails(
  wikidataId: string,
  parent: { time_start: number; time_end: number; title: string },
): Promise<SegmentDetailEvent[]> {
  const qid = normalizeQid(wikidataId)
  if (!qid) return []

  const entities = await wikidataGetEntities([qid])
  const entity = entities[qid]
  if (!entity?.claims) return []

  const pending: Array<{
    spec: PropertySpec
    entityQid?: string
    time_start: number
    time_end: number
  }> = []
  const pendingEntityIds = new Set<string>()

  for (const spec of PROPERTY_SPECS) {
    const claims = entity.claims[spec.pid]
    if (!claims) continue

    for (const claim of claims.slice(0, 12)) {
      const snak = claim.mainsnak
      if (snak.snaktype !== 'value' || !snak.datavalue) continue

      if (spec.mode === 'time' && snak.datavalue.type === 'time') {
        const year = parseWikidataYear(String(snak.datavalue.value?.time ?? ''))
        if (year == null || !inParentSpan(year, parent.time_start, parent.time_end)) continue
        pending.push({ spec, time_start: year, time_end: year })
        continue
      }

      if (spec.mode === 'entity' || spec.mode === 'entity-range') {
        const relatedQid = entityQidFromSnak(snak)
        if (!relatedQid) continue
        pendingEntityIds.add(relatedQid)

        const start =
          qualifierYear(claim, 'P580') ??
          qualifierYear(claim, 'P585') ??
          parent.time_start
        const end = qualifierYear(claim, 'P582') ?? start

        pending.push({
          spec,
          entityQid: relatedQid,
          time_start: start,
          time_end: end,
        })
      }
    }
  }

  const related = await wikidataGetEntities([...pendingEntityIds])
  const labels = { ...entities, ...related }

  const events: SegmentDetailEvent[] = []
  const seen = new Set<string>()

  for (const item of pending) {
    const [time_start, time_end] = clampRange(
      item.time_start,
      item.time_end,
      parent.time_start,
      parent.time_end,
    )
    const title = item.entityQid
      ? item.spec.title(labelFor(labels, item.entityQid))
      : item.spec.title('')

    const key = `${title}|${time_start}|${time_end}`
    if (seen.has(key)) continue
    seen.add(key)

    events.push({
      id: `wd-${item.spec.pid}-${item.entityQid ?? time_start}`,
      title,
      time_start,
      time_end,
      kind: item.spec.kind,
    })
  }

  return events.sort((a, b) => a.time_start - b.time_start).slice(0, 24)
}
