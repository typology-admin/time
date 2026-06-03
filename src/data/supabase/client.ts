import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { getSupabaseConfigError, isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from './env'

if (!isSupabaseConfigured()) {
  console.warn('[time]', getSupabaseConfigError())
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey || 'placeholder')
