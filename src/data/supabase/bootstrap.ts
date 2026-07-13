import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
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

let client: SupabaseClient<Database> | null = null
let initError: string | null = null

interface RuntimeConfig {
  supabaseUrl?: string
  anonKey?: string
  setupError?: string
}

function createFromConfig(cfg: RuntimeConfig): boolean {
  const url = cfg.supabaseUrl?.trim() ?? ''
  const key = cfg.anonKey?.trim()
  if (!key || !looksLikeSupabaseUrl(url)) return false
  client = createClient<Database>(url, key)
  return true
}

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

export async function initSupabase(): Promise<void> {
  if (client) return

  // .env.local via Vite (local dev and builds with VITE_* set)
  if (isSupabaseConfigured()) {
    client = createClient<Database>(supabaseUrl, supabaseAnonKey)
    return
  }

  if (typeof window !== 'undefined' && window.__TIME_CONFIG__?.anonKey && createFromConfig(window.__TIME_CONFIG__)) {
    return
  }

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

export function getSupabase(): SupabaseClient<Database> {
  if (client) return client
  throw new Error(initError ?? 'Supabase not initialized')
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
