const WIKIDATA_SPARQL = 'https://query.wikidata.org/sparql'

export interface WikidataCollectionItem {
  qid: string
  title: string
  time_start: number
  time_end: number
  bandQid?: string | null
  bandLabel?: string | null
  subgenreQid?: string | null
  subgenreLabel?: string | null
  countryQid?: string | null
  countryLabel?: string | null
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

function overlapsViewport(
  start: number,
  end: number,
  timeMin: number,
  timeMax: number,
): boolean {
  return end >= timeMin && start <= timeMax
}

async function runSparql(query: string): Promise<Record<string, string>[]> {
  const url = `${WIKIDATA_SPARQL}?format=json&query=${encodeURIComponent(query)}`
  const res = await fetch(url, {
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
}

function enrichedPersonQuery(parentQid: string, property: 'P136' | 'P361' | 'P921', limit: number): string {
  return `
SELECT ?person ?personLabel ?birth ?death ?band ?bandLabel ?subgenre ?subgenreLabel ?country ?countryLabel ?recordLabel ?recordLabelLabel WHERE {
  ?person wdt:P31/wdt:P279* wd:Q5 .
  ?person wdt:${property} wd:${parentQid} .
  OPTIONAL { ?person wdt:P569 ?birth }
  OPTIONAL { ?person wdt:P570 ?death }
  OPTIONAL {
    ?person wdt:P463 ?band .
    ?band wdt:P31/wdt:P279* wd:Q215380 .
  }
  OPTIONAL {
    ?person wdt:P136 ?subgenre .
    FILTER(?subgenre != wd:${parentQid})
  }
  OPTIONAL { ?person wdt:P27 ?country }
  OPTIONAL { ?person wdt:P264 ?recordLabel }
  FILTER(BOUND(?birth) || BOUND(?death))
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT ${limit}
`.trim()
}

function countQuery(parentQid: string, property: 'P136' | 'P361' | 'P921'): string {
  return `
SELECT (COUNT(DISTINCT ?person) AS ?count) WHERE {
  ?person wdt:P31/wdt:P279* wd:Q5 .
  ?person wdt:${property} wd:${parentQid} .
}
`.trim()
}

function bindingsToItems(
  rows: Record<string, string>[],
  timeMin: number,
  timeMax: number,
  presentYear = 2026,
): WikidataCollectionItem[] {
  const byPerson = new Map<string, WikidataCollectionItem>()

  for (const row of rows) {
    const qid = qidFromUri(row.person)
    if (!qid) continue

    const birth = parseWikidataYear(row.birth)
    let death = parseWikidataYear(row.death)
    if (birth == null && death == null) continue

    const time_start = birth ?? death!
    const time_end = death ?? presentYear
    if (time_end < time_start) continue
    if (!overlapsViewport(time_start, time_end, timeMin, timeMax)) continue

    const existing = byPerson.get(qid)
    const item: WikidataCollectionItem = existing ?? {
      qid,
      title: row.personLabel || qid,
      time_start,
      time_end,
    }

    const bandQid = qidFromUri(row.band)
    if (bandQid && !item.bandQid) {
      item.bandQid = bandQid
      item.bandLabel = row.bandLabel || bandQid
    }

    const subgenreQid = qidFromUri(row.subgenre)
    if (subgenreQid && !item.subgenreQid) {
      item.subgenreQid = subgenreQid
      item.subgenreLabel = row.subgenreLabel || subgenreQid
    }

    const countryQid = qidFromUri(row.country)
    if (countryQid && !item.countryQid) {
      item.countryQid = countryQid
      item.countryLabel = row.countryLabel || countryQid
    }

    const labelQid = qidFromUri(row.recordLabel)
    if (labelQid && !item.labelQid) {
      item.labelQid = labelQid
      item.labelLabel = row.recordLabelLabel || labelQid
    }

    byPerson.set(qid, item)
  }

  return [...byPerson.values()]
}

async function fetchTotalEstimate(parentQid: string): Promise<number | null> {
  for (const property of ['P136', 'P361', 'P921'] as const) {
    try {
      const rows = await runSparql(countQuery(parentQid, property))
      const raw = rows[0]?.count
      if (raw) {
        const n = Number.parseInt(raw, 10)
        if (Number.isFinite(n)) return n
      }
    } catch {
      /* next */
    }
  }
  return null
}

/** Fetch related people with band / sub-genre / country / label grouping hints. */
export async function fetchWikidataCollection(
  parentQid: string,
  viewport: { timeMin: number; timeMax: number },
  limit = 48,
): Promise<WikidataCollectionResult> {
  const qid = normalizeQid(parentQid)
  if (!qid) return { items: [], totalEstimate: null }

  const strategies: Array<'P136' | 'P361' | 'P921'> = ['P136', 'P361', 'P921']
  const merged: WikidataCollectionItem[] = []
  const seen = new Set<string>()

  for (const property of strategies) {
    if (merged.length >= limit) break
    try {
      const rows = await runSparql(enrichedPersonQuery(qid, property, limit))
      for (const item of bindingsToItems(rows, viewport.timeMin, viewport.timeMax)) {
        if (seen.has(item.qid)) continue
        seen.add(item.qid)
        merged.push(item)
        if (merged.length >= limit) break
      }
    } catch {
      /* try next strategy */
    }
  }

  const totalEstimate = await fetchTotalEstimate(qid)

  return {
    items: merged.sort((a, b) => b.time_start - a.time_start),
    totalEstimate,
  }
}
