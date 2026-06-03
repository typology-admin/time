#!/usr/bin/env node
import { execSync } from 'child_process'
import { writeFileSync, mkdirSync } from 'fs'

function gitCount(): number {
  try {
    return Number(execSync('git rev-list --count HEAD', { encoding: 'utf8' }).trim())
  } catch {
    return 0
  }
}

function gitShortSha(): string {
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim()
  } catch {
    return 'local'
  }
}

const build =
  Number(process.env.GITHUB_RUN_NUMBER || 0) ||
  gitCount() ||
  1
const sha =
  (process.env.GITHUB_SHA || process.env.CF_PAGES_COMMIT_SHA || gitShortSha()).slice(0, 7)
const builtAt = new Date().toISOString()

mkdirSync('public', { recursive: true })
const payload = { build, sha, builtAt, label: `v${build}` }
writeFileSync('public/version.json', JSON.stringify(payload, null, 2) + '\n')
console.log(`[time] Wrote public/version.json (${payload.label})`)
