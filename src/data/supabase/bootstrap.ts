import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import {
  DEFAULT_SUPABASE_URL,
  getSupabaseConfigError,
  isSupabaseConfigured,
  supabaseAnonKey,
  supabaseUrl,
} from './env'

declare global {
  interface Window {
    __TIME_CONFIG__?: { supabaseUrl?: string; anonKey?: string }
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
  const url = cfg.supabaseUrl?.trim() || DEFAULT_SUPABASE_URL
  const key = cfg.anonKey?.trim()
  if (!key) {
    if (cfg.setupError) initError = cfg.setupError
    return false
  }
  client = createClient<Database>(url, key)
  return true
}

async function loadRuntimeConfigFile(): Promise<RuntimeConfig | null> {
  try {
    const res = await fetch('/runtime-config.json', { cache: 'no-store' })
    const type = res.headers.get('content-type') ?? ''
    if (!res.ok || !type.includes('json')) return null
    return (await res.json()) as RuntimeConfig
  } catch {
    return null
  }
}

export async function initSupabase(): Promise<void> {
  if (client) return

  if (typeof window !== 'undefined' && window.__TIME_CONFIG__ && createFromConfig(window.__TIME_CONFIG__)) {
    return
  }

  const fileCfg = await loadRuntimeConfigFile()
  if (fileCfg && createFromConfig(fileCfg)) return

  if (isSupabaseConfigured()) {
    client = createClient<Database>(supabaseUrl, supabaseAnonKey)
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
