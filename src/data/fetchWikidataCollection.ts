const WIKIDATA_SPARQL = 'https://query.wikidata.org/sparql'

export interface WikidataCollectionItem {
  qid: string
  title: string
  time_start: number
  time_end: number
  entityType?: string
  organizationQid?: string | null
  organizationLabel?: string | null
  categoryQid?: string | null
  categoryLabel?: string | null
  countryQid?: string | null
  countryLabel?: string | null
  containerQid?: string | null
  containerLabel?: string | null
  /** Legacy music-specific fields (mapped into organization/category). */
  bandQid?: string | null
  bandLabel?: string | null
  subgenreQid?: string | null
  subgenreLabel?: string | null
  labelQid?: string | null
  labelLabel?: string | null
}

export interface WikidataCollectionResult {
  items: WikidataCollectionItem[]
  totalEstimate: number | null
}

function normalizeQid(wikidataId: string): string | null {
  const match = wikidataId.match(/^(Q\d+)/i)
  return match ? match[1].toUpperCase() : null
}

function qidFromUri(uri: string | undefined): string | null {
  if (!uri) return null
  const match = uri.match(/(Q\d+)$/i)
  return match ? match[1].toUpperCase() : null
}

function parseWikidataYear(raw: string | undefined): number | null {
  if (!raw) return null
  const match = raw.match(/^([+-])(\d+)-/)
  if (!match) return null
  const year = Number.parseInt(match[2], 10)
  if (!Number.isFinite(year)) return null
  return match[1] === '-' ? -year : year
}

function firstYear(...values: Array<string | undefined>): number | null {
  for (const v of values) {
    const y = parseWikidataYear(v)
    if (y != null) return y
  }
  return null
}

function overlapsViewport(
  start: number,
  end: number,
  timeMin: number,
  timeMax: number,
): boolean {
  return end >= timeMin && start <= timeMax
}

async function runSparql(query: string, timeoutMs = 9000): Promise<Record<string, string>[]> {
  const url = `${WIKIDATA_SPARQL}?format=json&query=${encodeURIComponent(query)}`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/sparql-results+json', 'User-Agent': 'time.typology.network/1.0' },
    })
    if (!res.ok) throw new Error(`Wikidata SPARQL failed (${res.status})`)
    const json = (await res.json()) as {
      results?: { bindings?: Array<Record<string, { value?: string }>> }
    }
    const bindings = json.results?.bindings ?? []
    return bindings.map((row) => {
      const out: Record<string, string> = {}
      for (const [key, val] of Object.entries(row)) {
        out[key] = val.value ?? ''
      }
      return out
    })
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Wikidata SPARQL timed out', { cause: err })
    }
    throw err
  } finally {
    clearTimeout(timer)
  }
}

function genericRelatedQuery(parentQid: string, limit: number): string {
  return `
SELECT ?item ?itemLabel ?birth ?death ?inception ?dissolved ?startTime ?endTime
       ?org ?orgLabel ?category ?categoryLabel ?country ?countryLabel ?container ?containerLabel WHERE {
  {
    ?item wdt:P31/wdt:P279* wd:Q5 .
    {
      ?item ?link wd:${parentQid} .
      FILTER(?link IN (wdt:P22, wdt:P25, wdt:P26, wdt:P40, wdt:P737, wdt:P802, wdt:P3342))
    } UNION {
      wd:${parentQid} ?link ?item .
      FILTER(?link IN (wdt:P22, wdt:P25, wdt:P26, wdt:P40, wdt:P737, wdt:P802, wdt:P3342))
    } UNION {
      ?item ?link wd:${parentQid} .
      FILTER(?link IN (wdt:P136, wdt:P361, wdt:P921, wdt:P710, wdt:P463))
    }
  } UNION {
    ?item wdt:P361 wd:${parentQid} .
  } UNION {
    wd:${parentQid} wdt:P527 ?item .
  } UNION {
    ?item wdt:P710 wd:${parentQid} .
  } UNION {
    ?item wdt:P749 wd:${parentQid} .
  } UNION {
    wd:${parentQid} wdt:P135 ?item .
  } UNION {
    wd:${parentQid} wdt:P737 ?item .
    ?item wdt:P31/wdt:P279* wd:Q5 .
  } UNION {
    ?item wdt:P737 wd:${parentQid} .
    ?item wdt:P31/wdt:P279* wd:Q5 .
  } UNION {
    wd:${parentQid} wdt:P3342 ?item .
    ?item wdt:P31/wdt:P279* wd:Q5 .
  } UNION {
    ?item wdt:P3342 wd:${parentQid} .
    ?item wdt:P31/wdt:P279* wd:Q5 .
  }
  OPTIONAL { ?item wdt:P569 ?birth }
  OPTIONAL { ?item wdt:P570 ?death }
  OPTIONAL { ?item wdt:P571 ?inception }
  OPTIONAL { ?item wdt:P576 ?dissolved }
  OPTIONAL { ?item wdt:P580 ?startTime }
  OPTIONAL { ?item wdt:P582 ?endTime }
  OPTIONAL { ?item (wdt:P463|wdt:P108|wdt:P54|wdt:P264) ?org . FILTER(?org != wd:${parentQid}) }
  OPTIONAL { ?item wdt:P136 ?category . FILTER(?category != wd:${parentQid}) }
  OPTIONAL { ?item (wdt:P27|wdt:P17) ?country }
  OPTIONAL { ?item wdt:P361 ?container . FILTER(?container != wd:${parentQid}) }
  FILTER(BOUND(?birth) || BOUND(?death) || BOUND(?inception) || BOUND(?dissolved) || BOUND(?startTime) || BOUND(?endTime))
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT ${limit}
`.trim()
}

function countQuery(parentQid: string): string {
  return `
SELECT (COUNT(DISTINCT ?item) AS ?count) WHERE {
  {
    ?item wdt:P31/wdt:P279* wd:Q5 .
    ?item ?link wd:${parentQid} .
    FILTER(?link IN (wdt:P136, wdt:P361, wdt:P921, wdt:P710, wdt:P463, wdt:P737, wdt:P802, wdt:P3342))
  } UNION {
    wd:${parentQid} ?link ?item .
    FILTER(?link IN (wdt:P737, wdt:P802, wdt:P3342))
    ?item wdt:P31/wdt:P279* wd:Q5 .
  } UNION {
    ?item wdt:P361 wd:${parentQid} .
  } UNION {
    wd:${parentQid} wdt:P527 ?item .
  } UNION {
    ?item wdt:P710 wd:${parentQid} .
  } UNION {
    wd:${parentQid} wdt:P135 ?item .
  }
}
`.trim()
}

function applyGroupingFields(item: WikidataCollectionItem, row: Record<string, string>): void {
  const orgQid = qidFromUri(row.org)
  if (orgQid && !item.organizationQid) {
    item.organizationQid = orgQid
    item.organizationLabel = row.orgLabel || orgQid
    item.bandQid = orgQid
    item.bandLabel = item.organizationLabel
  }

  const categoryQid = qidFromUri(row.category)
  if (categoryQid && !item.categoryQid) {
    item.categoryQid = categoryQid
    item.categoryLabel = row.categoryLabel || categoryQid
    item.subgenreQid = categoryQid
    item.subgenreLabel = item.categoryLabel
  }

  const countryQid = qidFromUri(row.country)
  if (countryQid && !item.countryQid) {
    item.countryQid = countryQid
    item.countryLabel = row.countryLabel || countryQid
  }

  const containerQid = qidFromUri(row.container)
  if (containerQid && !item.containerQid) {
    item.containerQid = containerQid
    item.containerLabel = row.containerLabel || containerQid
  }
}

function bindingsToItems(
  rows: Record<string, string>[],
  timeMin: number,
  timeMax: number,
  presentYear = 2026,
): WikidataCollectionItem[] {
  const byItem = new Map<string, WikidataCollectionItem>()

  for (const row of rows) {
    const qid = qidFromUri(row.item)
    if (!qid) continue

    const birth = parseWikidataYear(row.birth)
    const death = parseWikidataYear(row.death)
    const inception = parseWikidataYear(row.inception)
    const dissolved = parseWikidataYear(row.dissolved)
    const startTime = parseWikidataYear(row.startTime)

    const time_start =
      firstYear(row.birth, row.inception, row.startTime) ??
      firstYear(row.death, row.dissolved, row.endTime)
    let time_end =
      firstYear(row.death, row.dissolved, row.endTime) ?? presentYear
    if (time_start == null) continue
    if (birth == null && death == null && inception == null && dissolved == null && startTime == null) {
      continue
    }
    if (time_end < time_start) time_end = time_start
    if (!overlapsViewport(time_start, time_end, timeMin, timeMax)) continue

    const existing = byItem.get(qid)
    const item: WikidataCollectionItem = existing ?? {
      qid,
      title: row.itemLabel || qid,
      time_start,
      time_end,
      entityType: birth != null || death != null ? 'person' : 'entity',
    }

    applyGroupingFields(item, row)
    byItem.set(qid, item)
  }

  return [...byItem.values()]
}

async function fetchTotalEstimate(parentQid: string): Promise<number | null> {
  try {
    const rows = await runSparql(countQuery(parentQid))
    const raw = rows[0]?.count
    if (raw) {
      const n = Number.parseInt(raw, 10)
      if (Number.isFinite(n)) return n
    }
  } catch {
    /* optional */
  }
  return null
}

/** Fetch related entities with organization / category / country / container grouping hints. */
export async function fetchWikidataCollection(
  parentQid: string,
  viewport: { timeMin: number; timeMax: number },
  limit = 48,
): Promise<WikidataCollectionResult> {
  const qid = normalizeQid(parentQid)
  if (!qid) return { items: [], totalEstimate: null }

  let items: WikidataCollectionItem[] = []
  try {
    const rows = await runSparql(genericRelatedQuery(qid, limit))
    items = bindingsToItems(rows, viewport.timeMin, viewport.timeMax)
  } catch {
    // keep items empty
  }

  const totalEstimate = (await fetchTotalEstimate(qid)) ?? (items.length > 0 ? items.length : null)

  return {
    items: items.sort((a, b) => b.time_start - a.time_start).slice(0, limit),
    totalEstimate,
  }
}
