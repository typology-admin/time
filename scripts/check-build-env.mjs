#!/usr/bin/env node
/**
 * Fail production builds when Supabase env vars are missing (GitHub Actions).
 * Cloudflare Pages Git builds may proceed with a setup banner if vars are missing.
 */
import { resolveSupabaseEnv } from './supabase-env.mjs'

const isBuild = process.argv.includes('--build') || process.env.npm_lifecycle_event === 'build'
if (!isBuild) process.exit(0)

const { url, anonKey } = resolveSupabaseEnv()
const onCloudflarePages = process.env.CF_PAGES === '1'

if (anonKey && !url.includes('placeholder')) {
  process.exit(0)
}

if (onCloudflarePages) {
  console.warn(
    '[time] Warning: Supabase env vars missing — build will deploy with a setup message in the app.\n' +
      'Fix: Workers & Pages → time-5t3 → Settings → Environment variables → Production\n' +
      '  VITE_SUPABASE_URL = https://xkkwpjiabvlokrtisdmc.supabase.co\n' +
      '  VITE_SUPABASE_ANON_KEY = (Supabase dashboard anon key)\n',
  )
  process.exit(0)
}

console.error(
  '[time] Production build blocked — missing Supabase credentials.\n' +
    'Set GitHub Actions secrets (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) or config/supabase.build.json.\n' +
    'See docs/DEPLOY.md',
)
process.exit(1)
