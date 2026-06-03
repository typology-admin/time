#!/usr/bin/env node
import { readFileSync, readdirSync } from 'fs'

const configPath = 'dist/runtime-config.json'
let config
try {
  config = JSON.parse(readFileSync(configPath, 'utf8'))
} catch {
  console.error(`[time] Missing ${configPath}`)
  process.exit(1)
}

if (!config.anonKey || String(config.anonKey).length < 20) {
  if (config.setupError) {
    console.warn('[time] dist built without Supabase key — UI will show setup instructions')
  } else {
    console.error('[time] dist/runtime-config.json has invalid anonKey')
    process.exit(1)
  }
}

const indexHtml = readFileSync('dist/index.html', 'utf8')
if (!indexHtml.includes('__TIME_CONFIG__') || !indexHtml.includes('__TIME_VERSION__')) {
  console.error('[time] dist/index.html missing injected build meta')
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

console.log('[time] dist verified')
