import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import {
  DEFAULT_SUPABASE_URL,
  getSupabaseConfigError,
  isSupabaseConfigured,
  supabaseAnonKey,
  supabaseUrl,
} from './env'

let client: SupabaseClient<Database> | null = null
let initError: string | null = null

interface RuntimeConfig {
  supabaseUrl?: string
  anonKey?: string
}

export async function initSupabase(): Promise<void> {
  if (client) return

  try {
    const res = await fetch('/runtime-config.json', { cache: 'no-store' })
    if (res.ok) {
      const cfg = (await res.json()) as RuntimeConfig
      const url = cfg.supabaseUrl?.trim() || DEFAULT_SUPABASE_URL
      const key = cfg.anonKey?.trim()
      if (key) {
        client = createClient<Database>(url, key)
        return
      }
    }
  } catch (err) {
    console.warn('[time] runtime-config.json not loaded', err)
  }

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
