import type { TimelineNode, ViewportBounds } from './types/timeline'
import { dateToFractionalYear } from '../state/presentTime'
import { DAY_YEARS } from '../state/timeAxis'

const GDELT_DOC = 'https://api.gdeltproject.org/api/v2/doc/doc'
const CACHE_TTL_MS = 10 * 60 * 1000
const GDELT_MIN_INTERVAL_MS = 5500
const MAX_ARTICLES = 40

interface GdeltArticle {
  title?: string
  url?: string
  seendate?: string
  domain?: string
  language?: string
  sourcecountry?: string
}

interface GdeltPayload {
  articles?: GdeltArticle[]
}

const responseCache = new Map<string, { at: number; nodes: TimelineNode[] }>()
let lastGdeltRequestAt = 0
let gdeltQueue: Promise<void> = Promise.resolve()

function enqueueGdelt<T>(fn: () => Promise<T>): Promise<T> {
  const run = gdeltQueue.then(fn)
  gdeltQueue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

async function throttledGdeltFetch(url: string): Promise<Response> {
  const now = Date.now()
  const wait = Math.max(0, GDELT_MIN_INTERVAL_MS - (now - lastGdeltRequestAt))
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
  lastGdeltRequestAt = Date.now()
  return fetch(url)
}

function parseGdeltSeenDate(seen: string): Date | null {
  if (!/^\d{14}$/.test(seen)) return null
  const y = Number(seen.slice(0, 4))
  const m = Number(seen.slice(4, 6)) - 1
  const d = Number(seen.slice(6, 8))
  const h = Number(seen.slice(8, 10))
  const min = Number(seen.slice(10, 12))
  const sec = Number(seen.slice(12, 14))
  const date = new Date(y, m, d, h, min, sec)
  return Number.isFinite(date.getTime()) ? date : null
}

function timespanForViewport(viewport: ViewportBounds): string {
  const spanDays = Math.ceil((viewport.timeMax - viewport.timeMin) / DAY_YEARS)
  if (spanDays <= 1) return '1day'
  if (spanDays <= 3) return '3days'
  if (spanDays <= 7) return '1week'
  return '2weeks'
}

function gdeltQueryForLocale(locale: string): string {
  const lang = locale.split('-')[0]?.toLowerCase() ?? 'en'
  const langMap: Record<string, string> = {
    en: 'sourcelang:english',
    de: 'sourcelang:german',
    fr: 'sourcelang:french',
    es: 'sourcelang:spanish',
    sv: 'sourcelang:swedish',
  }
  return langMap[lang] ?? 'sourcelang:english'
}

function articleToNode(article: GdeltArticle, index: number): TimelineNode | null {
  const title = article.title?.trim()
  if (!title) return null

  const seen = article.seendate ? parseGdeltSeenDate(article.seendate) : null
  const t = seen ? dateToFractionalYear(seen) : dateToFractionalYear(new Date())
  const halfSpan = DAY_YEARS * 0.04

  return {
    id: `gdelt-${article.seendate ?? 'unknown'}-${index}-${hashId(title)}`,
    mesh_source: 'global',
    owner_id: null,
    entity_type: 'pulse_news',
    title: title.length > 120 ? `${title.slice(0, 117)}…` : title,
    time_start: t - halfSpan,
    time_end: t + halfSpan,
    lod_tier: 'tier_14_news',
    metadata: {
      category: 'pulse',
      pulseKind: 'news',
      source: 'gdelt',
      url: article.url,
      domain: article.domain,
      language: article.language,
      country: article.sourcecountry,
      seendate: article.seendate,
    },
    wikidata_id: null,
  }
}

function hashId(text: string): string {
  let hash = 0
  for (let i = 0; i < text.length; i++) hash = text.charCodeAt(i) + ((hash << 5) - hash)
  return String(Math.abs(hash))
}

async function fetchGdeltArticles(viewport: ViewportBounds, locale: string): Promise<GdeltArticle[]> {
  const params = new URLSearchParams({
    query: gdeltQueryForLocale(locale),
    mode: 'artlist',
    format: 'json',
    timespan: timespanForViewport(viewport),
    maxrecords: String(Math.min(MAX_ARTICLES, 250)),
    sort: 'DateDesc',
  })

  const res = await enqueueGdelt(() => throttledGdeltFetch(`${GDELT_DOC}?${params}`))
  const text = await res.text()
  if (!text.trim().startsWith('{')) return []

  try {
    const payload = JSON.parse(text) as GdeltPayload
    return payload.articles ?? []
  } catch {
    return []
  }
}

/** GDELT headlines as timeline nodes on the news LOD row. */
export async function fetchGdeltNewsNodes(
  viewport: ViewportBounds,
  locale = 'en',
): Promise<TimelineNode[]> {
  const cacheKey = `${locale}:${viewport.timeMin.toFixed(4)}:${viewport.timeMax.toFixed(4)}`
  const cached = responseCache.get(cacheKey)
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.nodes

  try {
    const articles = await fetchGdeltArticles(viewport, locale)
    const nodes = articles
      .map((article, index) => articleToNode(article, index))
      .filter((n): n is TimelineNode => n !== null)
      .filter((n) => n.time_end >= viewport.timeMin && n.time_start <= viewport.timeMax)

    responseCache.set(cacheKey, { at: Date.now(), nodes })
    return nodes
  } catch {
    return []
  }
}
