import type { TimelineNode, ViewportBounds } from './types/timeline'
import { dateToFractionalYear, presentFractionalYear } from '../state/presentTime'
import { astronomicalYearToDate } from '../state/formatYear'
import { DAY_YEARS } from '../state/timeAxis'

const FORECAST_API = 'https://api.open-meteo.com/v1/forecast'
const ARCHIVE_API = 'https://archive-api.open-meteo.com/v1/archive'
const CACHE_TTL_MS = 15 * 60 * 1000
const MAX_WEATHER_DAYS = 90

interface OpenMeteoDaily {
  daily?: {
    time?: string[]
    weathercode?: number[]
    temperature_2m_max?: number[]
    temperature_2m_min?: number[]
  }
}

const responseCache = new Map<string, { at: number; nodes: TimelineNode[] }>()

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function isoLocal(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

function dayStartFractional(date: Date): number {
  return dateToFractionalYear(new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0))
}

function weatherSummary(code: number, tMax: number, tMin: number, historical: boolean): string {
  const band =
    code === 0 ? 'Clear'
    : code <= 3 ? 'Partly cloudy'
    : code <= 48 ? 'Fog'
    : code <= 67 ? 'Rain'
    : code <= 77 ? 'Snow'
    : code <= 82 ? 'Showers'
    : 'Stormy'
  const prefix = historical ? 'Recorded' : 'Forecast'
  return `${prefix}: ${band} · ${Math.round(tMin)}–${Math.round(tMax)}°C`
}

function datesInViewport(viewport: ViewportBounds): { start: Date; end: Date; days: number } | null {
  const start = astronomicalYearToDate(viewport.timeMin)
  const end = astronomicalYearToDate(viewport.timeMax)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null
  start.setHours(0, 0, 0, 0)
  end.setHours(23, 59, 59, 999)
  const spanMs = end.getTime() - start.getTime()
  if (!Number.isFinite(spanMs)) return null
  const days = Math.min(Math.max(Math.ceil(spanMs / 86_400_000) + 1, 1), MAX_WEATHER_DAYS)
  return { start, end, days }
}

function dailyNodes(
  daily: OpenMeteoDaily['daily'],
  kind: 'forecast' | 'historical',
): TimelineNode[] {
  if (!daily?.time?.length) return []
  const now = presentFractionalYear()
  const nodes: TimelineNode[] = []

  for (let i = 0; i < daily.time.length; i++) {
    const iso = daily.time[i]
    const [y, m, d] = iso.split('-').map(Number)
    const date = new Date(y, m - 1, d, 12, 0, 0)
    const t0 = dayStartFractional(date) - DAY_YEARS * 0.45
    const t1 = dayStartFractional(date) + DAY_YEARS * 0.45
    if (kind === 'forecast' && t1 < now - DAY_YEARS) continue

    const code = daily.weathercode?.[i] ?? 0
    const tMax = daily.temperature_2m_max?.[i] ?? 0
    const tMin = daily.temperature_2m_min?.[i] ?? 0

    nodes.push({
      id: `weather-${kind}-${iso}`,
      mesh_source: 'global',
      owner_id: null,
      entity_type: kind === 'forecast' ? 'pulse_forecast' : 'pulse_historical_weather',
      title: weatherSummary(code, tMax, tMin, kind === 'historical'),
      time_start: t0,
      time_end: t1,
      lod_tier: 'tier_15_weather',
      metadata: {
        category: 'pulse',
        pulseKind: kind === 'forecast' ? 'forecast' : 'historical',
        source: 'open-meteo',
        date: iso,
        weathercode: code,
        tMax,
        tMin,
      },
      wikidata_id: null,
    })
  }
  return nodes
}

async function fetchForecast(lat: number, lon: number, days: number): Promise<OpenMeteoDaily['daily'] | null> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    daily: 'weathercode,temperature_2m_max,temperature_2m_min',
    timezone: 'auto',
    forecast_days: String(Math.min(Math.max(days, 1), 16)),
  })
  const res = await fetch(`${FORECAST_API}?${params}`)
  if (!res.ok) return null
  const payload = (await res.json()) as OpenMeteoDaily
  return payload.daily ?? null
}

async function fetchHistorical(
  lat: number,
  lon: number,
  startDate: string,
  endDate: string,
): Promise<OpenMeteoDaily['daily'] | null> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    start_date: startDate,
    end_date: endDate,
    daily: 'weathercode,temperature_2m_max,temperature_2m_min',
    timezone: 'auto',
  })
  const res = await fetch(`${ARCHIVE_API}?${params}`)
  if (!res.ok) return null
  const payload = (await res.json()) as OpenMeteoDaily
  return payload.daily ?? null
}

export interface WeatherPulseOptions {
  latitude?: number
  longitude?: number
}

/** Forecast + historical daily temperatures on the weather LOD row. */
export async function fetchWeatherPulseNodes(
  viewport: ViewportBounds,
  options: WeatherPulseOptions = {},
): Promise<TimelineNode[]> {
  const lat = options.latitude ?? 51.5074
  const lon = options.longitude ?? -0.1278
  const cacheKey = `${lat.toFixed(2)},${lon.toFixed(2)}:${viewport.timeMin.toFixed(4)}:${viewport.timeMax.toFixed(4)}`
  const cached = responseCache.get(cacheKey)
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.nodes

  const bounds = datesInViewport(viewport)
  if (!bounds) return []
  const { start, end } = bounds
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const histEnd = end < today ? isoLocal(end) : isoLocal(new Date(today.getTime() - 86_400_000))
  const histStart = isoLocal(start)
  const needsHistorical = start < today && histStart <= histEnd

  let forecastNodes: TimelineNode[] = []
  let historicalNodes: TimelineNode[] = []

  try {
    const spanDays = Math.ceil((viewport.timeMax - viewport.timeMin) / DAY_YEARS)
    const daily = await fetchForecast(lat, lon, spanDays)
    if (daily) forecastNodes = dailyNodes(daily, 'forecast')
  } catch {
    forecastNodes = []
  }

  if (needsHistorical) {
    try {
      const daily = await fetchHistorical(lat, lon, histStart, histEnd)
      if (daily) historicalNodes = dailyNodes(daily, 'historical')
    } catch {
      historicalNodes = []
    }
  }

  const byDate = new Map<string, TimelineNode>()
  for (const node of [...historicalNodes, ...forecastNodes]) {
    const date = String(node.metadata.date ?? '')
    if (!date) continue
    const existing = byDate.get(date)
    if (!existing || node.entity_type === 'pulse_forecast') {
      byDate.set(date, node)
    }
  }

  const nodes = [...byDate.values()].filter(
    (n) => n.time_end >= viewport.timeMin && n.time_start <= viewport.timeMax,
  )

  responseCache.set(cacheKey, { at: Date.now(), nodes })
  return nodes
}

export function defaultWeatherCoordinates(): { latitude: number; longitude: number } {
  return { latitude: 51.5074, longitude: -0.1278 }
}
