#!/usr/bin/env node
import { readFileSync, readdirSync } from 'fs'

const configPath = 'dist/runtime-config.json'
let config
try {
  config = JSON.parse(readFileSync(configPath, 'utf8'))
} catch {
  console.error(`[time] Missing ${configPath} — build must write runtime Supabase config`)
  process.exit(1)
}

if (!config.anonKey || String(config.anonKey).length < 20) {
  console.error('[time] dist/runtime-config.json has invalid anonKey')
  process.exit(1)
}

const assets = readdirSync('dist/assets').filter((f) => f.endsWith('.js'))
for (const file of assets) {
  const js = readFileSync(`dist/assets/${file}`, 'utf8')
  if (js.includes('placeholder.supabase.co')) {
    console.error(`[time] ${file} still contains placeholder.supabase.co`)
    process.exit(1)
  }
}

console.log('[time] dist verified: runtime-config.json + no placeholder in JS')
