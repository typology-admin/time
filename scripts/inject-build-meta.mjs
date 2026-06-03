#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'fs'

const indexPath = 'dist/index.html'
const config = JSON.parse(readFileSync('public/runtime-config.json', 'utf8'))
const version = JSON.parse(readFileSync('public/version.json', 'utf8'))

const script = `<script id="time-build-meta">window.__TIME_CONFIG__=${JSON.stringify(config)};window.__TIME_VERSION__=${JSON.stringify(version)};</script>`

let html = readFileSync(indexPath, 'utf8')
if (html.includes('id="time-build-meta"')) {
  html = html.replace(/<script id="time-build-meta">[\s\S]*?<\/script>/, script)
} else {
  html = html.replace('</head>', `  ${script}\n  </head>`)
}
writeFileSync(indexPath, html)
console.log('[time] Injected __TIME_CONFIG__ and __TIME_VERSION__ into dist/index.html')
