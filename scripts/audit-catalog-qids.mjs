/**
 * Audit every demo-catalog QID against its English Wikidata label.
 * Run: node scripts/audit-catalog-qids.mjs
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const WIKIDATA_API = 'https://www.wikidata.org/w/api.php'
const USER_AGENT = 'TimeTimeline/0.5 (https://github.com/typology-admin/time; demo-catalog QID audit)'
const BATCH = 50
const BATCH_DELAY_MS = 400
const MAX_RETRIES = 4

function normalizeName(s) {
  return String(s)
    .replace(/\([^)]*\)/g, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim()
}

const STOP = new Set([
  'the', 'of', 'and', 'de', 'di', 'von', 'van', 'le', 'la', 'great', 'saint', 'st',
  'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'era', 'peak', 'biome',
  'event', 'period', 'empire', 'kingdom', 'early', 'ancient', 'modern',
])

function significantWords(s) {
  return normalizeName(s)
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
}

function labelMatchesTitle(title, label) {
  const t = normalizeName(title)
  const l = normalizeName(label)
  if (!t || !l) return false
  if (l.length >= 4 && t.includes(l)) return true
  if (t.length >= 4 && l.includes(t)) return true
  const tw = significantWords(title)
  const lw = significantWords(label)
  if (tw.length === 0 || lw.length === 0) return false
  const lset = new Set(lw)
  const overlap = tw.filter((w) => lset.has(w))
  if (overlap.length === 0) return false
  if (tw.length >= 2) return overlap.length >= 2
  return overlap.length >= 1
}

function entityMatchesTitle(title, entity) {
  const label = entity?.labels?.en?.value
  if (labelMatchesTitle(title, label)) return true
  const aliases = entity?.aliases?.en ?? []
  if (aliases.some((alias) => labelMatchesTitle(title, alias?.value))) return true
  const desc = entity?.descriptions?.en?.value
  if (desc && labelMatchesTitle(title, desc) && label && labelMatchesTitle(title, label)) return true
  return false
}

function apiQid(raw) {
  const match = String(raw ?? '').match(/^(Q\d+)/i)
  return match ? match[1].toUpperCase() : null
}

async function sleep(ms) {
  await new Promise((r) => setTimeout(r, ms))
}

async function wikidataGet(params) {
  const url = new URL(WIKIDATA_API)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  url.searchParams.set('format', 'json')
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const res = await fetch(url.toString(), {
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
    })
    if (res.ok) return res.json()
    if (res.status !== 429 && res.status !== 503) {
      throw new Error(`Wikidata HTTP ${res.status} for ${url}`)
    }
    if (attempt === MAX_RETRIES) return null
    await sleep(BATCH_DELAY_MS * (attempt + 2))
  }
  return null
}

async function fetchEntities(qids) {
  const json = await wikidataGet({
    action: 'wbgetentities',
    ids: qids.join('|'),
    props: 'labels|aliases|descriptions',
    languages: 'en',
    languagefallback: '1',
  })
  return json?.entities ?? null
}

async function searchEntity(title) {
  const json = await wikidataGet({
    action: 'wbsearchentities',
    search: title,
    language: 'en',
    type: 'item',
    limit: '5',
  })
  return json?.search ?? []
}

const catalog = JSON.parse(readFileSync(join(root, 'src/data/demo-catalog.json'), 'utf8'))
const rows = []
for (const row of catalog) {
  const [slug, entityType, title, , , , , wid] = row
  if (String(wid ?? '').startsWith('FT:')) continue
  const qid = apiQid(wid)
  if (!qid) continue
  rows.push({ slug, entityType, title, rawId: String(wid), qid })
}

const uniqueQids = [...new Set(rows.map((r) => r.qid))]
const entities = {}
for (let i = 0; i < uniqueQids.length; i += BATCH) {
  const batch = uniqueQids.slice(i, i + BATCH)
  const got = await fetchEntities(batch)
  if (!got) {
    console.error(`[audit] failed to fetch batch at ${i}`)
    process.exit(1)
  }
  Object.assign(entities, got)
  process.stderr.write(`[audit] fetched ${Math.min(i + BATCH, uniqueQids.length)}/${uniqueQids.length} QIDs\n`)
  await sleep(BATCH_DELAY_MS)
}

const ok = []
const missing = []
const mismatches = []

for (const row of rows) {
  const entity = entities[row.qid]
  const label = entity?.labels?.en?.value ?? null
  const missingEntity = !entity || entity.missing === ''
  if (missingEntity || !label) {
    missing.push({ ...row, wikidataLabel: label, reason: missingEntity ? 'missing-entity' : 'no-en-label' })
    continue
  }
  if (entityMatchesTitle(row.title, entity)) {
    ok.push(row)
    continue
  }
  mismatches.push({
    ...row,
    wikidataLabel: label,
    wikidataDescription: entity?.descriptions?.en?.value ?? '',
  })
}

const suggestions = []
for (const m of mismatches) {
  const hits = await searchEntity(m.title)
  await sleep(120)
  const better = hits.find((hit) => {
    const id = String(hit.id ?? '').toUpperCase()
    if (id === m.qid) return false
    return labelMatchesTitle(m.title, hit.label) || labelMatchesTitle(m.title, hit.description ?? '')
  })
  suggestions.push({
    ...m,
    suggestedQid: better?.id ?? null,
    suggestedLabel: better?.label ?? null,
    suggestedDescription: better?.description ?? null,
  })
}

const clearable = suggestions.filter((s) => !s.suggestedQid)
const fixable = suggestions.filter((s) => s.suggestedQid)

console.log(JSON.stringify({
  checked: rows.length,
  uniqueQids: uniqueQids.length,
  matched: ok.length,
  missing: missing.length,
  mismatches: mismatches.length,
  fixable: fixable.length,
  clearable: clearable.length,
  missingRows: missing,
  mismatchRows: suggestions,
}, null, 2))
