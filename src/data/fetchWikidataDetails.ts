import type { SegmentDetailDateSource, SegmentDetailEvent, SegmentDetailKind } from './segmentDetails'
import { isUnresolvedQidLabel } from './wikidataId'

const WIKIDATA_API = 'https://www.wikidata.org/w/api.php'

interface PropertySpec {
  pid: string
  kind: SegmentDetailKind
  title: (label: string) => string
  mode: 'time' | 'entity' | 'entity-range'
  /** When true, place undated entity claims across the parent segment span. */
  parentSpanFallback?: boolean
}

const PROPERTY_SPECS: PropertySpec[] = [
  { pid: 'P569', kind: 'birth', title: () => 'Born', mode: 'time' },
  { pid: 'P570', kind: 'death', title: () => 'Died', mode: 'time' },
  { pid: 'P19', kind: 'location', title: (l) => `Born in ${l}`, mode: 'entity', parentSpanFallback: true },
  { pid: 'P20', kind: 'location', title: (l) => `Died in ${l}`, mode: 'entity', parentSpanFallback: true },
  { pid: 'P937', kind: 'location', title: (l) => `Worked in ${l}`, mode: 'entity-range', parentSpanFallback: true },
  { pid: 'P551', kind: 'location', title: (l) => `Lived in ${l}`, mode: 'entity-range', parentSpanFallback: true },
  { pid: 'P276', kind: 'location', title: (l) => `Located in ${l}`, mode: 'entity', parentSpanFallback: true },
  { pid: 'P135', kind: 'event', title: (l) => `Movement: ${l}`, mode: 'entity', parentSpanFallback: true },
  { pid: 'P737', kind: 'relationship', title: (l) => `Influenced by ${l}`, mode: 'entity', parentSpanFallback: true },
  { pid: 'P802', kind: 'relationship', title: (l) => `Student of ${l}`, mode: 'entity', parentSpanFallback: true },
  { pid: 'P3342', kind: 'relationship', title: (l) => `${l}`, mode: 'entity', parentSpanFallback: true },
  { pid: 'P26', kind: 'marriage', title: (l) => `Married ${l}`, mode: 'entity', parentSpanFallback: true },
  { pid: 'P22', kind: 'family', title: (l) => `Father: ${l}`, mode: 'entity', parentSpanFallback: true },
  { pid: 'P25', kind: 'family', title: (l) => `Mother: ${l}`, mode: 'entity', parentSpanFallback: true },
  { pid: 'P40', kind: 'child', title: (l) => `Child: ${l}`, mode: 'entity', parentSpanFallback: true },
  { pid: 'P800', kind: 'publication', title: (l) => l, mode: 'entity', parentSpanFallback: true },
  { pid: 'P166', kind: 'award', title: (l) => l, mode: 'entity', parentSpanFallback: true },
  { pid: 'P527', kind: 'work', title: (l) => l, mode: 'entity-range', parentSpanFallback: true },
  { pid: 'P39', kind: 'event', title: (l) => l, mode: 'entity-range', parentSpanFallback: true },
  { pid: 'P112', kind: 'event', title: (l) => `Founded by ${l}`, mode: 'entity', parentSpanFallback: true },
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
  labels?: Record<string, { value: string }>
}

const PERSON_INSTANCE_QID = 'Q5'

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

/** Prefer publication / inception dates from the related item (e.g. a product). */
const RELATED_ENTITY_DATE_PIDS = ['P577', 'P571', 'P580', 'P585', 'P582'] as const

function yearsFromRelatedEntity(entity: WikidataEntity | undefined): {
  start: number
  end: number
} | null {
  if (!entity?.claims) return null
  const years: number[] = []
  for (const pid of RELATED_ENTITY_DATE_PIDS) {
    for (const claim of entity.claims[pid] ?? []) {
      const snak = claim.mainsnak
      if (snak?.snaktype !== 'value' || snak.datavalue?.type !== 'time') continue
      const y = parseWikidataYear(String(snak.datavalue.value?.time ?? ''))
      if (y != null) years.push(y)
    }
  }
  if (years.length === 0) return null
  return { start: Math.min(...years), end: Math.max(...years) }
}

function personLifespanFromEntity(
  entity: WikidataEntity | undefined,
  presentYear = new Date().getFullYear(),
): { start: number; end: number } | null {
  if (!entity?.claims) return null
  const birth = entity.claims.P569?.[0]?.mainsnak
  const death = entity.claims.P570?.[0]?.mainsnak
  const birthYear =
    birth?.snaktype === 'value' && birth.datavalue?.type === 'time'
      ? parseWikidataYear(String(birth.datavalue.value?.time ?? ''))
      : null
  const deathYear =
    death?.snaktype === 'value' && death.datavalue?.type === 'time'
      ? parseWikidataYear(String(death.datavalue.value?.time ?? ''))
      : null
  if (birthYear == null && deathYear == null) return null
  return {
    start: birthYear ?? deathYear!,
    end: deathYear ?? Math.max(birthYear ?? presentYear, presentYear),
  }
}

function entityInstanceQids(entity: WikidataEntity | undefined): string[] {
  if (!entity?.claims) return []
  const out: string[] = []
  for (const claim of entity.claims.P31 ?? []) {
    const qid = entityQidFromSnak(claim.mainsnak)
    if (qid) out.push(qid)
  }
  return out
}

function relatedEntityType(entity: WikidataEntity | undefined): 'person' | 'entity' {
  if (!entity?.claims) return 'entity'
  if ((entity.claims.P569?.length ?? 0) > 0 || (entity.claims.P570?.length ?? 0) > 0) return 'person'
  return entityInstanceQids(entity).includes(PERSON_INSTANCE_QID) ? 'person' : 'entity'
}

function standaloneRelatedSpan(
  entity: WikidataEntity | undefined,
): { start: number; end: number } | null {
  return personLifespanFromEntity(entity) ?? yearsFromRelatedEntity(entity)
}

function resolveEntityClaimYears(
  claim: WikidataClaim,
  relatedEntity: WikidataEntity | undefined,
  kind: SegmentDetailKind,
): { start: number; end: number } | null {
  const qualStart = qualifierYear(claim, 'P580') ?? qualifierYear(claim, 'P585')
  const qualEnd = qualifierYear(claim, 'P582')
  if (qualStart != null) {
    return { start: qualStart, end: qualEnd ?? qualStart }
  }
  // Awards: never use the prize’s founding/inception year as the receipt date.
  if (kind === 'award') return null
  return yearsFromRelatedEntity(relatedEntity)
}

function spanOverlapsParent(
  start: number,
  end: number,
  parentStart: number,
  parentEnd: number,
): boolean {
  const margin = Math.max(2, (parentEnd - parentStart) * 0.02)
  return end >= parentStart - margin && start <= parentEnd + margin
}

async function wikidataGetEntities(ids: string[]): Promise<Record<string, WikidataEntity>> {
  if (ids.length === 0) return {}

  const url = new URL(WIKIDATA_API)
  url.searchParams.set('action', 'wbgetentities')
  url.searchParams.set('ids', ids.join('|'))
  url.searchParams.set('format', 'json')
  url.searchParams.set('props', 'claims|labels')
  url.searchParams.set('languages', 'en')
  url.searchParams.set('languagefallback', '1')
  url.searchParams.set('origin', '*')

  const res = await fetch(url.toString(), {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'TimeTimeline/0.5 (https://github.com/typology-admin/time; segment details)',
    },
  })
  if (!res.ok) return {}
  const json = (await res.json()) as { entities?: Record<string, WikidataEntity> }
  return json.entities ?? {}
}

function labelFor(entities: Record<string, WikidataEntity>, qid: string): string | null {
  const labels = entities[qid]?.labels
  const label = labels?.en?.value?.trim() || Object.values(labels ?? {})[0]?.value?.trim()
  if (!label || isUnresolvedQidLabel(label)) return null
  return label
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

  const pendingTime: Array<{ spec: PropertySpec; time_start: number; time_end: number }> = []
  const pendingEntities: Array<{ spec: PropertySpec; entityQid: string; claim: WikidataClaim }> =
    []

  for (const spec of PROPERTY_SPECS) {
    const claims = entity.claims[spec.pid]
    if (!claims) continue

    for (const claim of claims.slice(0, 12)) {
      const snak = claim.mainsnak
      if (snak.snaktype !== 'value' || !snak.datavalue) continue

      if (spec.mode === 'time' && snak.datavalue.type === 'time') {
        const year = parseWikidataYear(String(snak.datavalue.value?.time ?? ''))
        if (year == null || !inParentSpan(year, parent.time_start, parent.time_end)) continue
        pendingTime.push({ spec, time_start: year, time_end: year })
        continue
      }

      if (spec.mode === 'entity' || spec.mode === 'entity-range') {
        const relatedQid = entityQidFromSnak(snak)
        if (!relatedQid) continue
        pendingEntities.push({ spec, entityQid: relatedQid, claim })
      }
    }
  }

  const related = await wikidataGetEntities([...new Set(pendingEntities.map((p) => p.entityQid))])
  const labels = { ...entities, ...related }

  const events: SegmentDetailEvent[] = []
  const seen = new Set<string>()

  const pushEvent = (
    spec: PropertySpec,
    title: string,
    time_start: number,
    time_end: number,
    idSuffix: string,
    dateSource: SegmentDetailDateSource,
    relatedQid?: string,
    relatedTitle?: string,
    relatedEntity?: WikidataEntity,
  ) => {
    if (!spanOverlapsParent(time_start, time_end, parent.time_start, parent.time_end)) return
    const [s, e] = clampRange(time_start, time_end, parent.time_start, parent.time_end)
    const key = `${title}|${s}|${e}`
    if (seen.has(key)) return
    seen.add(key)
    events.push({
      id: `wd-${spec.pid}-${idSuffix}-${s}`,
      title,
      time_start: s,
      time_end: e,
      kind: spec.kind,
      dateSource,
      relatedQid,
      relatedTitle,
      relatedTimeStart: standaloneRelatedSpan(relatedEntity)?.start,
      relatedTimeEnd: standaloneRelatedSpan(relatedEntity)?.end,
      relatedEntityType: relatedEntityType(relatedEntity),
    })
  }

  for (const item of pendingTime) {
    pushEvent(
      item.spec,
      item.spec.title(''),
      item.time_start,
      item.time_end,
      String(item.time_start),
      'point',
    )
  }

  for (const item of pendingEntities) {
    const relatedEntity = related[item.entityQid]
    let resolved = resolveEntityClaimYears(item.claim, relatedEntity, item.spec.kind)
    let dateSource: SegmentDetailDateSource = 'resolved'
    if (!resolved && item.spec.parentSpanFallback !== false) {
      resolved = { start: parent.time_start, end: parent.time_end }
      dateSource = 'parent-fallback'
    }
    if (!resolved) continue
    const entityLabel = labelFor(labels, item.entityQid)
    if (!entityLabel) continue
    const title = item.spec.title(entityLabel)
    if (isUnresolvedQidLabel(title)) continue
    pushEvent(
      item.spec,
      title,
      resolved.start,
      resolved.end,
      item.entityQid,
      dateSource,
      item.entityQid,
      entityLabel,
      relatedEntity,
    )
  }

  return events.sort((a, b) => a.time_start - b.time_start).slice(0, 36)
}
