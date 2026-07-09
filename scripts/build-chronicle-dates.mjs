/**
 * Fetch Wikidata birth/death/inception/publication dates (month+day) for demo catalog Q-ids.
 * Run: node scripts/build-chronicle-dates.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const catalog = JSON.parse(readFileSync(join(root, 'src/data/demo-catalog.json'), 'utf8'))
const existing = JSON.parse(readFileSync(join(root, 'src/data/chronicle-precise-dates.json'), 'utf8'))

const WIKIDATA_API = 'https://www.wikidata.org/w/api.php'

function parseMonthDay(time) {
  const match = String(time).match(/^[+-]\d+-(\d{2})-(\d{2})/)
  if (!match) return null
  const month = Number(match[1])
  const day = Number(match[2])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  if (month === 0 || day === 0) return null
  return { month, day }
}

async function fetchEntities(qids) {
  const url = new URL(WIKIDATA_API)
  url.searchParams.set('action', 'wbgetentities')
  url.searchParams.set('ids', qids.join('|'))
  url.searchParams.set('props', 'claims')
  url.searchParams.set('format', 'json')
  url.searchParams.set('origin', '*')
  const res = await fetch(url)
  if (!res.ok) return {}
  const json = await res.json()
  return json.entities ?? {}
}

function firstTimeClaim(entity, pid) {
  const claim = entity?.claims?.[pid]?.[0]?.mainsnak
  if (claim?.snaktype !== 'value' || claim.datavalue?.type !== 'time') return null
  return claim.datavalue.value?.time ?? null
}

const byKey = new Map(existing.map((row) => [`${row.nodeId}::${row.momentKey}`, row]))

const qidRows = catalog.filter((row) => /^Q\d+$/i.test(row[7]))
const batchSize = 50

for (let i = 0; i < qidRows.length; i += batchSize) {
  const batch = qidRows.slice(i, i + batchSize)
  const qids = batch.map((row) => row[7].toUpperCase())
  const entities = await fetchEntities(qids)

  for (const [slug, entityType, , , , , , qid] of batch) {
    const entity = entities[qid.toUpperCase()]
    if (!entity || entity.missing === '') continue
    const nodeId = `demo-${slug}`
    const birth = parseMonthDay(firstTimeClaim(entity, 'P569'))
    const death = parseMonthDay(firstTimeClaim(entity, 'P570'))
    const inception = parseMonthDay(firstTimeClaim(entity, 'P571'))
    const publication = parseMonthDay(firstTimeClaim(entity, 'P577'))

    if (entityType === 'person') {
      if (birth) byKey.set(`${nodeId}::birth`, { nodeId, momentKey: 'birth', ...birth })
      if (death) byKey.set(`${nodeId}::death`, { nodeId, momentKey: 'death', ...death })
    } else {
      if (inception) byKey.set(`${nodeId}::start`, { nodeId, momentKey: 'start', ...inception })
      const end = parseMonthDay(firstTimeClaim(entity, 'P576'))
      if (end) byKey.set(`${nodeId}::end`, { nodeId, momentKey: 'end', ...end })
      if (publication) byKey.set(`${nodeId}::main`, { nodeId, momentKey: 'main', ...publication })
    }
  }
  await new Promise((r) => setTimeout(r, 200))
}

const out = [...byKey.values()].sort((a, b) =>
  a.nodeId.localeCompare(b.nodeId) || a.momentKey.localeCompare(b.momentKey),
)
writeFileSync(join(root, 'src/data/chronicle-precise-dates.json'), `${JSON.stringify(out, null, 2)}\n`)
console.log(`Wrote ${out.length} precise chronicle dates`)
