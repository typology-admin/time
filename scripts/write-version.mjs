#!/usr/bin/env node
import { writeFileSync, mkdirSync } from 'fs'

const build = Number(process.env.GITHUB_RUN_NUMBER || process.env.BUILD_NUMBER || 0) || 1
const sha = (process.env.GITHUB_SHA || 'local').slice(0, 7)
const builtAt = new Date().toISOString()

mkdirSync('public', { recursive: true })
const payload = { build, sha, builtAt, label: `v${build}` }
writeFileSync('public/version.json', JSON.stringify(payload, null, 2) + '\n')
console.log(`[time] Wrote public/version.json (${payload.label})`)
