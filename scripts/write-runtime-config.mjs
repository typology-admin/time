#!/usr/bin/env node
import { writeFileSync, mkdirSync } from 'fs'
import { resolveSupabaseEnv } from './supabase-env.mjs'

const { url, anonKey, setupError } = resolveSupabaseEnv()

mkdirSync('public', { recursive: true })
writeFileSync(
  'public/runtime-config.json',
  JSON.stringify(
    {
      supabaseUrl: url,
      anonKey,
      ...(setupError ? { setupError } : {}),
    },
    null,
    2,
  ) + '\n',
)

if (anonKey) {
  console.log('[time] Wrote public/runtime-config.json')
} else {
  console.warn('[time] Wrote public/runtime-config.json (no anon key — app will show setup instructions)')
  console.warn('[time] Local dev: delete public/runtime-config.json and use .env.local instead.')
}
