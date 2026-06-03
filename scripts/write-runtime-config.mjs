#!/usr/bin/env node
import { writeFileSync, mkdirSync } from 'fs'

const url = (process.env.VITE_SUPABASE_URL || 'https://xkkwpjiabvlokrtisdmc.supabase.co').trim()
const anonKey = (process.env.VITE_SUPABASE_ANON_KEY || '').trim()

if (!anonKey) {
  console.error('[time] VITE_SUPABASE_ANON_KEY is required to write public/runtime-config.json')
  process.exit(1)
}

mkdirSync('public', { recursive: true })
writeFileSync(
  'public/runtime-config.json',
  JSON.stringify({ supabaseUrl: url, anonKey }, null, 2) + '\n',
)
console.log('[time] Wrote public/runtime-config.json')
