const WIKIDATA_API = 'https://www.wikidata.org/w/api.php'

function normalizeQid(wikidataId: string): string | null {
  const match = wikidataId.match(/^(Q\d+)/i)
  return match ? match[1].toUpperCase() : null
}

type WikidataEntity = {
  claims?: Record<
    string,
    Array<{
      mainsnak: {
        datavalue?: { type?: string; value?: string }
      }
    }>
  >
  sitelinks?: Record<string, { title: string }>
}

async function getEntity(qid: string, props: string): Promise<WikidataEntity | null> {
  const url = new URL(WIKIDATA_API)
  url.searchParams.set('action', 'wbgetentities')
  url.searchParams.set('ids', qid)
  url.searchParams.set('format', 'json')
  url.searchParams.set('props', props)
  url.searchParams.set('languages', 'en')
  url.searchParams.set('origin', '*')

  const res = await fetch(url.toString(), { headers: { Accept: 'application/json' } })
  if (!res.ok) return null
  const json = (await res.json()) as { entities?: Record<string, WikidataEntity> }
  return json.entities?.[qid] ?? null
}

export function commonsImageUrl(filename: string, width = 96): string {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(filename)}?width=${width}`
}

export async function fetchWikidataImageUrl(wikidataId: string): Promise<string | null> {
  const qid = normalizeQid(wikidataId)
  if (!qid) return null

  const entity = await getEntity(qid, 'claims')
  const claim = entity?.claims?.P18?.[0]?.mainsnak
  if (claim?.datavalue?.type !== 'string') return null
  const filename = claim.datavalue.value
  if (!filename) return null
  return commonsImageUrl(filename, 96)
}

export async function fetchWikipediaArticleUrl(wikidataId: string): Promise<string | null> {
  const qid = normalizeQid(wikidataId)
  if (!qid) return null

  const entity = await getEntity(qid, 'sitelinks')
  const title = entity?.sitelinks?.enwiki?.title
  if (title) {
    return `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`
  }
  return `https://www.wikidata.org/wiki/${qid}`
}
