#!/usr/bin/env node
/**
 * Resolve Cloudflare Pages project name for deploy.
 * - Honors CLOUDFLARE_PAGES_PROJECT if set
 * - Else finds project with custom domain PAGES_CUSTOM_DOMAIN (default time.typology.network)
 * - Else falls back to PAGES_PROJECT_DEFAULT (time-typology)
 */
const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID
const TOKEN = process.env.CLOUDFLARE_API_TOKEN
const OVERRIDE = process.env.CLOUDFLARE_PAGES_PROJECT?.trim()
const DOMAIN = (process.env.PAGES_CUSTOM_DOMAIN || 'time.typology.network').trim()
const FALLBACK = (process.env.PAGES_PROJECT_DEFAULT || 'time-typology').trim()

if (!ACCOUNT_ID || !TOKEN) {
  console.error('[time] CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN are required')
  process.exit(1)
}

if (OVERRIDE) {
  console.log(OVERRIDE)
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

async function projectHasDomain(projectName) {
  const domains = await api(
    `/accounts/${ACCOUNT_ID}/pages/projects/${encodeURIComponent(projectName)}/domains`,
  )
  return domains.some((d) => d.name === DOMAIN || d.domain === DOMAIN)
}

async function main() {
  const projects = await api(`/accounts/${ACCOUNT_ID}/pages/projects?per_page=50`)
  for (const p of projects) {
    if (await projectHasDomain(p.name)) {
      console.error(`[time] Found Pages project "${p.name}" for domain ${DOMAIN}`)
      console.log(p.name)
      return
    }
  }
  console.error(
    `[time] No Pages project with domain ${DOMAIN} in account ${ACCOUNT_ID.slice(0, 8)}… — using fallback "${FALLBACK}"`,
  )
  console.log(FALLBACK)
}

main().catch((err) => {
  console.error('[time]', err.message)
  process.exit(1)
})
