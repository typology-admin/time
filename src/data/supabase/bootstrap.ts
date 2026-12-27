import { createTimelineClient, type TimelineClient } from './client'
import {
  getSupabaseConfigError,
  isSupabaseConfigured,
  looksLikeSupabaseUrl,
  supabaseAnonKey,
  supabaseUrl,
} from './env'

declare global {
  interface Window {
    __TIME_CONFIG__?: { supabaseUrl?: string; anonKey?: string; setupError?: string }
    __TIME_VERSION__?: { build: number; sha: string; label?: string; builtAt?: string }
  }
}

let client: TimelineClient | null = null
let initError: string | null = null
let initPromise: Promise<void> | null = null

interface RuntimeConfig {
  supabaseUrl?: string
  anonKey?: string
  setupError?: string
}

function createFromConfig(cfg: RuntimeConfig): boolean {
  const url = cfg.supabaseUrl?.trim() ?? ''
  const key = cfg.anonKey?.trim()
  if (!key || !looksLikeSupabaseUrl(url)) return false
  client = createTimelineClient(url, key)
  initError = null
  return true
}

function tryCreateFromKnownConfig(): boolean {
  if (client) return true
  if (isSupabaseConfigured()) {
    client = createTimelineClient(supabaseUrl, supabaseAnonKey)
    return true
  }
  if (typeof window !== 'undefined' && window.__TIME_CONFIG__) {
    if (createFromConfig(window.__TIME_CONFIG__)) return true
    const setupError = window.__TIME_CONFIG__.setupError?.trim()
    if (setupError && !window.__TIME_CONFIG__.anonKey?.trim()) {
      initError = setupError
    }
  }
  return false
}

tryCreateFromKnownConfig()

async function loadRuntimeConfigFile(): Promise<RuntimeConfig | null> {
  try {
    const res = await fetch('/runtime-config.json', { cache: 'no-store' })
    const type = res.headers.get('content-type') ?? ''
    if (!res.ok || !type.includes('json')) return null
    const cfg = (await res.json()) as RuntimeConfig
    if (!cfg.anonKey?.trim()) return null
    return cfg
  } catch {
    return null
  }
}

function localDevConfigError(): string {
  return (
    'Local dev: copy .env.example to .env.local and set VITE_SUPABASE_ANON_KEY ' +
    '(Supabase → Project Settings → API). Remove public/runtime-config.json if it has no key.'
  )
}

async function doInit(): Promise<void> {
  if (tryCreateFromKnownConfig()) return

  const fileCfg = await loadRuntimeConfigFile()
  if (fileCfg && createFromConfig(fileCfg)) return

  if (import.meta.env.DEV) {
    initError = localDevConfigError()
    return
  }

  const stale = await fetch('/runtime-config.json', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
  if (stale?.setupError) {
    initError = stale.setupError as string
    return
  }

  initError = getSupabaseConfigError()
}

export function initSupabase(): Promise<void> {
  if (client) return Promise.resolve()
  if (!initPromise) initPromise = doInit()
  return initPromise
}

export function getSupabase(): TimelineClient {
  if (client) return client
  throw new Error(initError ?? 'Supabase not initialized')
}

export function tryGetSupabase(): TimelineClient | null {
  return client
}

export function getInitError(): string | null {
  return initError
}

export function getBuildVersion(): string {
  const v = typeof window !== 'undefined' ? window.__TIME_VERSION__ : undefined
  if (v?.label) return v.label
  if (v?.build) return `v${v.build}`
  return 'dev'
}
