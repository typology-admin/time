const WIKIDATA_API = 'https://www.wikidata.org/w/api.php'
const COMMONS_API = 'https://commons.wikimedia.org/w/api.php'

const commonsThumbCache = new Map<string, string>()

function normalizeQid(wikidataId: string): string | null {
  const match = wikidataId.match(/^(Q\d+)/i)
  return match ? match[1].toUpperCase() : null
}

type WikidataEntity = {
  labels?: Record<string, { value: string }>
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

const NAME_STOP = new Set([
  'the', 'of', 'and', 'de', 'di', 'von', 'van', 'le', 'la', 'great', 'saint', 'st',
  'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x',
])

function significantNameWords(s: string): string[] {
  return s
    .replace(/\([^)]*\)/g, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 2 && !NAME_STOP.has(w))
}

/** True when Wikidata label plausibly matches the timeline segment title. */
export function wikidataLabelMatchesTitle(timelineTitle: string, wikidataLabel: string): boolean {
  const normalize = (s: string) =>
    s
      .replace(/\([^)]*\)/g, '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .trim()

  const title = normalize(timelineTitle)
  const label = normalize(wikidataLabel)
  if (!title || !label) return false
  if (label.length >= 4 && title.includes(label)) return true
  if (title.length >= 4 && label.includes(title)) return true

  const tw = significantNameWords(timelineTitle)
  const lw = significantNameWords(wikidataLabel)
  if (tw.length === 0 || lw.length === 0) return false
  const lset = new Set(lw)
  const overlap = tw.filter((w) => lset.has(w))
  if (overlap.length === 0) return false
  // Multi-word titles need more than a single shared given name (e.g. "John").
  if (tw.length >= 2) return overlap.length >= 2
  return overlap.length >= 1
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

function commonsFilenameFromFilePathUrl(url: string): string | null {
  const match = url.match(/Special:FilePath\/([^?#]+)/i)
  return match ? decodeURIComponent(match[1]) : null
}

/** Direct upload.wikimedia.org thumb URL — required for canvas export (CORS-safe). */
export async function fetchCommonsThumbUrl(filename: string, width = 96): Promise<string | null> {
  const title = filename.startsWith('File:') ? filename : `File:${filename}`
  const cacheKey = `${title}::${width}`
  const cached = commonsThumbCache.get(cacheKey)
  if (cached) return cached

  const url = new URL(COMMONS_API)
  url.searchParams.set('action', 'query')
  url.searchParams.set('titles', title)
  url.searchParams.set('prop', 'imageinfo')
  url.searchParams.set('iiprop', 'url')
  url.searchParams.set('iiurlwidth', String(width))
  url.searchParams.set('format', 'json')
  url.searchParams.set('origin', '*')

  const res = await fetch(url.toString(), { headers: { Accept: 'application/json' } })
  if (!res.ok) return null
  const json = (await res.json()) as {
    query?: { pages?: Record<string, { imageinfo?: Array<{ thumburl?: string; url?: string }> }> }
  }
  for (const page of Object.values(json.query?.pages ?? {})) {
    const info = page.imageinfo?.[0]
    const thumb = info?.thumburl ?? info?.url ?? null
    if (thumb) {
      commonsThumbCache.set(cacheKey, thumb)
      return thumb
    }
  }
  return null
}

export async function resolveCanvasImageUrl(src: string, width = 720): Promise<string> {
  if (/commons\.wikimedia\.org\/wiki\/Special:FilePath\//i.test(src)) {
    const filename = commonsFilenameFromFilePathUrl(src)
    if (filename) {
      const thumb = await fetchCommonsThumbUrl(filename, width)
      if (thumb) return thumb
    }
  }
  return src
}

export async function loadImageForCanvas(src: string, width = 720): Promise<HTMLImageElement | null> {
  try {
    const resolved = await resolveCanvasImageUrl(src, width)
    const res = await fetch(resolved)
    if (!res.ok) return null
    const blob = await res.blob()
    const objectUrl = URL.createObjectURL(blob)
    try {
      return await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image()
        img.onload = () => resolve(img)
        img.onerror = () => reject(new Error('Image decode failed'))
        img.src = objectUrl
      })
    } finally {
      URL.revokeObjectURL(objectUrl)
    }
  } catch {
    return null
  }
}

export async function fetchWikidataImageUrl(
  wikidataId: string,
  width = 96,
  options?: { expectedTitle?: string },
): Promise<string | null> {
  const qid = normalizeQid(wikidataId)
  if (!qid) return null

  const entity = await getEntity(qid, 'claims|labels')
  const expected = options?.expectedTitle?.trim()
  if (expected) {
    const label = entity?.labels?.en?.value
    if (!label || !wikidataLabelMatchesTitle(expected, label)) return null
  }
  const claim = entity?.claims?.P18?.[0]?.mainsnak
  if (claim?.datavalue?.type !== 'string') return null
  const filename = claim.datavalue.value
  if (!filename) return null
  return fetchCommonsThumbUrl(filename, width)
}

export async function fetchWikipediaArticleUrl(
  wikidataId: string,
  options?: { expectedTitle?: string },
): Promise<string | null> {
  const qid = normalizeQid(wikidataId)
  if (!qid) return null

  const entity = await getEntity(qid, 'labels|sitelinks')
  const expected = options?.expectedTitle?.trim()
  if (expected) {
    const label = entity?.labels?.en?.value
    if (!label || !wikidataLabelMatchesTitle(expected, label)) {
      return `https://www.wikidata.org/wiki/${qid}`
    }
  }

  const title = entity?.sitelinks?.enwiki?.title
  if (title) {
    return `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`
  }
  return `https://www.wikidata.org/wiki/${qid}`
}
