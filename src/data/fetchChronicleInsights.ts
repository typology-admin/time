import { loadDemoCatalog } from './demoNodes'
import {
  findCatalogNodeByWikidataId,
  registerChronicleMoments,
  type ChronicleMoment,
  type ChronicleMomentKind,
} from './chronicleMoments'

const WIKIMEDIA_ON_THIS_DAY = 'https://api.wikimedia.org/feed/v1/wikipedia'
const USER_AGENT = 'time.typology.network/1.0'
const CACHE_TTL_MS = 5 * 60 * 1000

type OnThisDaySection = 'selected' | 'events' | 'births' | 'deaths' | 'holidays'

interface OnThisDayPage {
  wikibase_item?: string
  titles?: { normalized?: string; canonical?: string }
  thumbnail?: { source?: string; width?: number; height?: number }
}

interface OnThisDayEntry {
  year: number
  text: string
  pages?: OnThisDayPage[]
}

interface OnThisDayPayload {
  births?: OnThisDayEntry[]
  deaths?: OnThisDayEntry[]
  events?: OnThisDayEntry[]
  holidays?: OnThisDayEntry[]
  selected?: OnThisDayEntry[]
}

const SECTIONS: ReadonlyArray<{ section: OnThisDaySection; kind: ChronicleMomentKind; boost: number }> = [
  { section: 'selected', kind: 'event', boost: 14 },
  { section: 'events', kind: 'event', boost: 12 },
  { section: 'births', kind: 'birth', boost: 11 },
  { section: 'deaths', kind: 'death', boost: 11 },
  { section: 'holidays', kind: 'event', boost: 8 },
]

const responseCache = new Map<string, { at: number; moments: ChronicleMoment[] }>()

function cacheKey(calendarYear: number, month: number, day: number, wikiLang: string): string {
  return `v2:${wikiLang}:${calendarYear}-${month}-${day}`
}

function normalizeQid(raw: string | null | undefined): string | null {
  if (!raw) return null
  const match = raw.match(/^(Q\d+)/i)
  return match ? match[1].toUpperCase() : null
}

function wikiLangForLocale(locale: string): string {
  const base = locale.split('-')[0]?.toLowerCase() ?? 'en'
  if (base === 'en' || base === 'de' || base === 'sv' || base === 'fr' || base === 'es') return base
  return 'en'
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

function entryTitle(entry: OnThisDayEntry): string {
  const fromPage = entry.pages?.[0]?.titles?.normalized?.trim()
  if (fromPage) return fromPage
  const comma = entry.text.indexOf(',')
  if (comma > 0) return entry.text.slice(0, comma).trim()
  return entry.text.trim()
}

function wikipediaUrl(wikiLang: string, entry: OnThisDayEntry): string | null {
  const title = entry.pages?.[0]?.titles?.canonical ?? entry.pages?.[0]?.titles?.normalized
  if (!title) return null
  return `https://${wikiLang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`
}

function entryThumbnail(entry: OnThisDayEntry): string | null {
  for (const page of entry.pages ?? []) {
    const source = page.thumbnail?.source?.trim()
    if (source) return source
  }
  return null
}

function momentFromEntry(
  entry: OnThisDayEntry,
  kind: ChronicleMomentKind,
  boost: number,
  calendarYear: number,
  month: number,
  day: number,
  wikiLang: string,
  section: OnThisDaySection,
  index: number,
): ChronicleMoment & { score: number } {
  const wikidata_id = normalizeQid(entry.pages?.[0]?.wikibase_item)
  const catalogNode = findCatalogNodeByWikidataId(wikidata_id)
  const title = entryTitle(entry)
  const id = `wiki::${calendarYear}::${month}::${day}::${section}::${wikidata_id ?? index}::${kind}`
  const catalogNodeId = catalogNode?.id ?? null

  return {
    id,
    parentId: catalogNodeId ?? id,
    parentTitle: catalogNode?.title ?? title,
    detailId: null,
    nodeId: catalogNodeId ?? id,
    title,
    year: entry.year,
    month,
    day,
    precision: 'day',
    kind,
    wikidata_id,
    source: 'wikipedia',
    catalogNodeId,
    description: entry.text.trim(),
    wikipediaTitle: entry.pages?.[0]?.titles?.canonical ?? entry.pages?.[0]?.titles?.normalized ?? null,
    wikipediaUrl: wikipediaUrl(wikiLang, entry),
    thumbnailUrl: entryThumbnail(entry),
    score: boost,
  }
}

async function fetchOnThisDay(month: number, day: number, wikiLang: string): Promise<OnThisDayPayload> {
  const url = `${WIKIMEDIA_ON_THIS_DAY}/${wikiLang}/onthisday/all/${pad2(month)}/${pad2(day)}`
  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
  })
  if (!res.ok) {
    throw new Error(`Wikipedia on-this-day failed (${res.status})`)
  }
  return (await res.json()) as OnThisDayPayload
}

export async function fetchChronicleInsights(
  calendarYear: number,
  month: number,
  day: number,
  locale: string,
  limit = 12,
): Promise<ChronicleMoment[]> {
  await loadDemoCatalog()
  const wikiLang = wikiLangForLocale(locale)
  const key = cacheKey(calendarYear, month, day, wikiLang)
  const cached = responseCache.get(key)
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    registerChronicleMoments(cached.moments)
    return cached.moments
  }

  let payload: OnThisDayPayload
  try {
    payload = await fetchOnThisDay(month, day, wikiLang)
  } catch (err) {
    if (wikiLang !== 'en') {
      payload = await fetchOnThisDay(month, day, 'en')
    } else {
      throw err
    }
  }

  const deduped = new Map<string, ChronicleMoment & { score: number }>()

  for (const { section, kind, boost } of SECTIONS) {
    const entries = payload[section] ?? []
    entries.forEach((entry, index) => {
      if (entry.year !== calendarYear) return
      const moment = momentFromEntry(entry, kind, boost, calendarYear, month, day, wikiLang, section, index)
      const dedupeKey = `${moment.wikidata_id ?? moment.title}::${moment.kind}`
      const existing = deduped.get(dedupeKey)
      if (!existing || moment.score > existing.score) {
        deduped.set(dedupeKey, moment)
      }
    })
  }

  const moments = [...deduped.values()]
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, limit)
    .map(({ score: _score, ...moment }) => moment)

  responseCache.set(key, { at: Date.now(), moments })
  registerChronicleMoments(moments)
  return moments
}
