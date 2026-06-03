#!/usr/bin/env node
/**
 * Fail production builds when Supabase env vars are missing (CI / Pages).
 * Skip for local `vite` dev — dev server sets import.meta.env from .env.local.
 */
const isBuild = process.argv.includes('--build') || process.env.npm_lifecycle_event === 'build'
if (!isBuild) process.exit(0)

const url = process.env.VITE_SUPABASE_URL?.trim()
const key = process.env.VITE_SUPABASE_ANON_KEY?.trim()

const missing = []
if (!url) missing.push('VITE_SUPABASE_URL')
if (!key) missing.push('VITE_SUPABASE_ANON_KEY')

if (missing.length === 0) {
  if (url.includes('placeholder')) {
    console.error('[time] VITE_SUPABASE_URL must not be a placeholder.')
    process.exit(1)
  }
  process.exit(0)
}

console.error(
  `[time] Production build blocked — missing: ${missing.join(', ')}.\n` +
    'Set GitHub Actions secrets or Cloudflare Pages env vars, then redeploy.\n' +
    'See docs/DEPLOY.md',
)
process.exit(1)
