/**
 * Spot-check demo catalog Wikidata IDs against English labels and aliases.
 * Run: node scripts/verify-wikidata-ids.mjs
 * Exits 1 if any checked title clearly mismatches Wikidata.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const WIKIDATA_API = 'https://www.wikidata.org/w/api.php'
const BATCH = 10
const BATCH_DELAY_MS = 1200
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
  'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x',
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
  return aliases.some((alias) => labelMatchesTitle(title, alias?.value))
}

async function sleep(ms) {
  await new Promise((r) => setTimeout(r, ms))
}

async function fetchLabels(qids) {
  const url = new URL(WIKIDATA_API)
  url.searchParams.set('action', 'wbgetentities')
  url.searchParams.set('ids', qids.join('|'))
  url.searchParams.set('format', 'json')
  url.searchParams.set('props', 'labels|aliases')
  url.searchParams.set('languages', 'en')
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const res = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'time-timeline/0.1 (demo catalog verify)',
      },
    })
    if (res.ok) {
      const json = await res.json()
      return json.entities ?? {}
    }
    if (res.status !== 429) {
      throw new Error(`Wikidata HTTP ${res.status}`)
    }
    if (attempt === MAX_RETRIES) {
      return null
    }
    await sleep(BATCH_DELAY_MS * (attempt + 2))
  }
  return {}
}

const catalog = JSON.parse(readFileSync(join(root, 'src/data/demo-catalog.json'), 'utf8'))
const people = catalog.filter(
  (row) => (row[1] === 'person' || row[1] === 'organization') && /^Q\d+$/i.test(String(row[7] ?? '')),
)

const mismatches = []
const skipped = []
for (let i = 0; i < people.length; i += BATCH) {
  const batch = people.slice(i, i + BATCH)
  const qids = batch.map((row) => String(row[7]).match(/^Q\d+/i)[0].toUpperCase())
  const entities = await fetchLabels(qids)
  if (entities === null) {
    for (let j = 0; j < batch.length; j++) {
      const [slug, , title] = batch[j]
      skipped.push({ slug, title, qid: qids[j] })
    }
    await sleep(BATCH_DELAY_MS)
    continue
  }
  for (let j = 0; j < batch.length; j++) {
    const [slug, , title, , , , , wid] = batch[j]
    const qid = qids[j]
    const entity = entities[qid]
    const label = entity?.labels?.en?.value
    if (!label) continue
    if (!entityMatchesTitle(title, entity)) {
      mismatches.push({ slug, title, qid, wikidataLabel: label })
    }
  }
  await sleep(BATCH_DELAY_MS)
}

if (mismatches.length === 0) {
  console.log(`[time] Wikidata OK — ${people.length - skipped.length}/${people.length} people/orgs checked`)
  if (skipped.length) {
    console.warn(`[time] Wikidata skipped ${skipped.length} rows due to rate limiting`)
  }
  process.exit(0)
}

console.error(`[time] Wikidata label mismatches (${mismatches.length}):`)
for (const m of mismatches.slice(0, 30)) {
  console.error(`  ${m.slug}: "${m.title}" → ${m.qid} is "${m.wikidataLabel}"`)
}
if (mismatches.length > 30) console.error(`  … and ${mismatches.length - 30} more`)
if (skipped.length) {
  console.error(`[time] Wikidata skipped ${skipped.length} rows due to rate limiting`)
}
process.exit(1)
