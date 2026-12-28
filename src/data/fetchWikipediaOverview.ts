import { parseWikidataYear } from './fetchWikidataDetails'
import { fetchWikidataImageUrl, fetchWikipediaArticleUrl } from './fetchWikidataMedia'
import { formatYearPlain } from '../state/formatYear'

const WIKIDATA_API = 'https://www.wikidata.org/w/api.php'

export interface OverviewFact {
  label: string
  value: string
}

export interface WikipediaOverview {
  title: string
  qid: string | null
  description: string | null
  extract: string | null
  imageUrl: string | null
  wikipediaUrl: string | null
  wikidataUrl: string | null
  facts: OverviewFact[]
}

function normalizeQid(wikidataId: string): string | null {
  const match = wikidataId.match(/^(Q\d+)/i)
  return match ? match[1].toUpperCase() : null
}

function trimExtract(text: string, maxLen = 720): string {
  const trimmed = text.trim()
  if (trimmed.length <= maxLen) return trimmed
  const slice = trimmed.slice(0, maxLen)
  const lastStop = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('.\n'))
  if (lastStop > maxLen * 0.55) return `${slice.slice(0, lastStop + 1).trim()}…`
  return `${slice.trim()}…`
}

type WikidataOverviewEntity = {
  labels?: Record<string, { value: string }>
  descriptions?: Record<string, { value: string }>
  sitelinks?: Record<string, { title: string }>
  claims?: Record<
    string,
    Array<{
      mainsnak: {
        datavalue?: {
          type?: string
          value?: string | { time?: string; 'numeric-id'?: number }
        }
      }
    }>
  >
}

async function getOverviewEntity(qid: string, language: string): Promise<WikidataOverviewEntity | null> {
  const url = new URL(WIKIDATA_API)
  url.searchParams.set('action', 'wbgetentities')
  url.searchParams.set('ids', qid)
  url.searchParams.set('format', 'json')
  url.searchParams.set('props', 'labels|descriptions|claims|sitelinks')
  url.searchParams.set('languages', language)
  url.searchParams.set('origin', '*')

  const res = await fetch(url.toString(), { headers: { Accept: 'application/json' } })
  if (!res.ok) return null
  const json = (await res.json()) as { entities?: Record<string, WikidataOverviewEntity> }
  return json.entities?.[qid] ?? null
}

async function resolveEntityLabels(qids: string[], language: string): Promise<Record<string, string>> {
  if (!qids.length) return {}
  const url = new URL(WIKIDATA_API)
  url.searchParams.set('action', 'wbgetentities')
  url.searchParams.set('ids', qids.join('|'))
  url.searchParams.set('format', 'json')
  url.searchParams.set('props', 'labels')
  url.searchParams.set('languages', `${language}|en`)
  url.searchParams.set('origin', '*')

  const res = await fetch(url.toString(), { headers: { Accept: 'application/json' } })
  if (!res.ok) return {}
  const json = (await res.json()) as { entities?: Record<string, WikidataOverviewEntity> }
  const out: Record<string, string> = {}
  for (const [id, entity] of Object.entries(json.entities ?? {})) {
    const label = entity.labels?.[language]?.value ?? entity.labels?.en?.value
    if (label) out[id] = label
  }
  return out
}

type WikidataClaimRow = NonNullable<WikidataOverviewEntity['claims']>[string][number]

function entityQidFromClaim(claim: WikidataClaimRow): string | null {
  const value = claim?.mainsnak?.datavalue?.value
  if (value && typeof value === 'object' && 'numeric-id' in value) {
    const id = value['numeric-id']
    return id != null ? `Q${id}` : null
  }
  return null
}

function yearFromTimeClaim(claim: WikidataClaimRow): number | null {
  const value = claim?.mainsnak?.datavalue?.value
  if (value && typeof value === 'object' && 'time' in value) {
    return parseWikidataYear(String(value.time ?? ''))
  }
  return null
}

async function wikipediaExtract(title: string, language: string): Promise<string | null> {
  const url = new URL(`https://${language}.wikipedia.org/w/api.php`)
  url.searchParams.set('action', 'query')
  url.searchParams.set('prop', 'extracts')
  url.searchParams.set('exintro', '1')
  url.searchParams.set('explaintext', '1')
  url.searchParams.set('titles', title)
  url.searchParams.set('format', 'json')
  url.searchParams.set('origin', '*')

  const res = await fetch(url.toString(), { headers: { Accept: 'application/json' } })
  if (!res.ok) return null
  const json = (await res.json()) as { query?: { pages?: Record<string, { extract?: string; missing?: string }> } }
  const page = Object.values(json.query?.pages ?? {})[0]
  if (!page || page.missing !== undefined) return null
  const extract = page.extract?.trim()
  return extract ? trimExtract(extract) : null
}

async function buildFacts(entity: WikidataOverviewEntity, language: string): Promise<OverviewFact[]> {
  const claims = entity.claims ?? {}
  const relatedQids: string[] = []
  const factSpecs: Array<{ label: string; pid: string; limit: number }> = [
    { label: 'Born', pid: 'P569', limit: 1 },
    { label: 'Died', pid: 'P570', limit: 1 },
    { label: 'Occupation', pid: 'P106', limit: 2 },
    { label: 'Movement', pid: 'P135', limit: 2 },
    { label: 'Genre', pid: 'P136', limit: 2 },
    { label: 'Citizenship', pid: 'P27', limit: 2 },
    { label: 'Born in', pid: 'P19', limit: 1 },
    { label: 'Died in', pid: 'P20', limit: 1 },
  ]

  const pending: Array<{ label: string; qids: string[]; years: number[] }> = []

  for (const spec of factSpecs) {
    const rows = claims[spec.pid] ?? []
    const qids: string[] = []
    const years: number[] = []
    for (const claim of rows.slice(0, spec.limit)) {
      const qid = entityQidFromClaim(claim)
      if (qid) {
        qids.push(qid)
        relatedQids.push(qid)
      }
      const year = yearFromTimeClaim(claim)
      if (year != null) years.push(year)
    }
    if (qids.length || years.length) pending.push({ label: spec.label, qids, years })
  }

  const labels = await resolveEntityLabels([...new Set(relatedQids)], language)
  const facts: OverviewFact[] = []

  for (const item of pending) {
    if (item.years.length) {
      facts.push({
        label: item.label,
        value: item.years.map((y) => formatYearPlain(y)).join(', '),
      })
      continue
    }
    const values = item.qids.map((qid) => labels[qid] ?? qid).filter(Boolean)
    if (values.length) facts.push({ label: item.label, value: values.join(', ') })
  }

  return facts.slice(0, 8)
}

export async function fetchWikipediaOverview(
  qid: string | null,
  fallbackTitle: string,
  language = 'en',
): Promise<WikipediaOverview> {
  const normalizedQid = qid ? normalizeQid(qid) : null
  if (!normalizedQid) {
    const searchUrl = `https://${language}.wikipedia.org/w/index.php?search=${encodeURIComponent(fallbackTitle)}`
    return {
      title: fallbackTitle,
      qid: null,
      description: null,
      extract: null,
      imageUrl: null,
      wikipediaUrl: searchUrl,
      wikidataUrl: null,
      facts: [],
    }
  }

  const entity = await getOverviewEntity(normalizedQid, language)
  const title =
    entity?.labels?.[language]?.value ??
    entity?.labels?.en?.value ??
    fallbackTitle
  const description =
    entity?.descriptions?.[language]?.value ??
    entity?.descriptions?.en?.value ??
    null

  const wikiTitle =
    entity?.sitelinks?.[`${language}wiki`]?.title ??
    entity?.sitelinks?.enwiki?.title ??
    null

  const [wikipediaUrl, imageUrl, extract, facts] = await Promise.all([
    fetchWikipediaArticleUrl(normalizedQid, { expectedTitle: fallbackTitle }),
    fetchWikidataImageUrl(normalizedQid, 360),
    wikiTitle ? wikipediaExtract(wikiTitle, language) : Promise.resolve(null),
    entity ? buildFacts(entity, language) : Promise.resolve([]),
  ])

  return {
    title,
    qid: normalizedQid,
    description,
    extract,
    imageUrl,
    wikipediaUrl:
      wikipediaUrl ??
      (wikiTitle
        ? `https://${language}.wikipedia.org/wiki/${encodeURIComponent(wikiTitle.replace(/ /g, '_'))}`
        : `https://${language}.wikipedia.org/w/index.php?search=${encodeURIComponent(fallbackTitle)}`),
    wikidataUrl: `https://www.wikidata.org/wiki/${normalizedQid}`,
    facts,
  }
}
