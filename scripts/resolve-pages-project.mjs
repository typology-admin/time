#!/usr/bin/env node
/**
 * Resolve Cloudflare Pages project name for deploy (stdout = project name only).
 * Never fails the process — falls back on API errors so CI can create/deploy.
 */
const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID
const TOKEN = process.env.CLOUDFLARE_API_TOKEN
const OVERRIDE = process.env.CLOUDFLARE_PAGES_PROJECT?.trim()
const DOMAIN = (process.env.PAGES_CUSTOM_DOMAIN || 'time.typology.network').trim()
const FALLBACK = (process.env.PAGES_PROJECT_DEFAULT || 'time-typology').trim()

/** Pages project name, not the *.pages.dev URL or custom domain. */
function normalizeProjectName(raw) {
  let name = raw.trim()
  if (!name) return name
  name = name.replace(/^https?:\/\//, '').split('/')[0]
  if (name.endsWith('.pages.dev')) {
    name = name.slice(0, -'.pages.dev'.length)
  }
  return name
}

function log(...args) {
  console.error('[time]', ...args)
}

function emit(name) {
  const trimmed = String(name).trim()
  if (!trimmed) {
    log('Empty project name, using fallback')
    process.stdout.write(`${FALLBACK}\n`)
    return
  }
  process.stdout.write(`${trimmed}\n`)
}

if (OVERRIDE) {
  const project = normalizeProjectName(OVERRIDE)
  if (project !== OVERRIDE.trim()) {
    log(`Normalized CLOUDFLARE_PAGES_PROJECT "${OVERRIDE}" → "${project}" (use project name, not *.pages.dev URL)`)
  } else {
    log(`Using CLOUDFLARE_PAGES_PROJECT: ${project}`)
  }
  emit(project)
  process.exit(0)
}

if (!ACCOUNT_ID || !TOKEN) {
  log('Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN — using fallback')
  emit(FALLBACK)
  process.exit(0)
}

const headers = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }

async function api(path) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${path}`, { headers })
  const body = await res.json()
  if (!body.success) {
    const msg = body.errors?.map((e) => e.message).join('; ') || res.statusText
    throw new Error(msg)
  }
  return body.result
}

function domainMatches(entry) {
  if (!entry || typeof entry !== 'object') return false
  const candidates = [entry.name, entry.domain, entry.hostname].filter(Boolean)
  return candidates.some((d) => d === DOMAIN || d.endsWith(DOMAIN))
}

async function projectHasDomain(projectName) {
  try {
    const domains = await api(
      `/accounts/${ACCOUNT_ID}/pages/projects/${encodeURIComponent(projectName)}/domains`,
    )
    if (!Array.isArray(domains)) return false
    return domains.some(domainMatches)
  } catch (err) {
    log(`Domains check failed for "${projectName}":`, err.message)
    return false
  }
}

async function main() {
  let projects
  try {
    projects = await api(`/accounts/${ACCOUNT_ID}/pages/projects?per_page=50`)
  } catch (err) {
    log('Pages project list failed:', err.message)
    emit(FALLBACK)
    return
  }

  if (!Array.isArray(projects) || projects.length === 0) {
    log('No Pages projects in account — using fallback')
    emit(FALLBACK)
    return
  }

  for (const p of projects) {
    if (p?.name && (await projectHasDomain(p.name))) {
      log(`Found Pages project "${p.name}" for domain ${DOMAIN}`)
      emit(p.name)
      return
    }
  }

  log(
    `No project with domain ${DOMAIN} (account ${ACCOUNT_ID.slice(0, 8)}…) — using fallback "${FALLBACK}"`,
  )
  log('Projects in account:', projects.map((p) => p.name).join(', '))
  emit(FALLBACK)
}

main().catch((err) => {
  log('Resolve error:', err.message)
  emit(FALLBACK)
})
