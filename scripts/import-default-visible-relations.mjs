/**
 * Import Wikidata relation expansions for all default-visible LOD band segments.
 *
 *   node scripts/import-default-visible-relations.mjs
 *   node scripts/import-default-visible-relations.mjs --dry-run --limit 20
 *
 * Writes:
 *   scripts/catalog-relations-generated.mjs
 *   src/data/relations-by-anchor-slug.json
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { RELATIONS_CONTEXT_CATALOG } from './catalog-relations-context.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const WIKIDATA_SPARQL = 'https://query.wikidata.org/sparql'

const DEFAULT_VISIBLE_TIERS = new Set([
  'tier_1_galactic',
  'tier_2_geologic',
  'tier_3_era',
  'tier_5_human',
])

const VIEWPORT = { timeMin: -13_800_000_000, timeMax: 2026 }
const PRESENT_YEAR = 2026

/** Curated anchor → related slugs (keep in sync with segmentRelations.ts). */
const RELATED_SLUGS_BY_SLUG = {
  mozart: ['jc-bach', 'bach', 'haydn', 'beethoven', 'classical-music'],
  beethoven: ['mozart', 'haydn', 'bach', 'classical-music', 'romantic-music'],
  bach: ['mozart', 'handel', 'jc-bach', 'baroque-music', 'baroque'],
  'jc-bach': ['mozart', 'bach', 'haydn', 'classical-music'],
  haydn: ['mozart', 'beethoven', 'jc-bach', 'classical-music'],
  einstein: ['curie', 'bohr', 'relativity', 'newton'],
  churchill: ['ww2', 'uk-pm-churchill', 'ww1'],
  'us-pres-lincoln': ['american-civil', 'us-pres-washington'],
  roman: [
    'caesar', 'augustus', 'tiberius', 'caligula', 'claudius', 'nero', 'vespasian', 'titus',
    'trajan', 'hadrian', 'marcus-aurelius', 'commodus', 'septimius-severus', 'diocletian',
    'constantine', 'theodosius', 'honorius', 'greece', 'byzantine', 'jesus',
  ],
  impressionism: ['post-impression', 'monet', 'van-gogh'],
  'post-impression': ['impressionism', 'monet', 'van-gogh', 'baroque'],
  'van-gogh': ['monet', 'post-impression', 'impressionism', 'rembrandt'],
  'renaissance-art': ['renaissance-era', 'rembrandt', 'baroque'],
  'enlightenment-philosophy': ['enlightenment', 'voltaire', 'kant'],
  'silent-film': ['charlie-chaplin', 'buster-keaton', 'metropolis', 'hollywood'],
  hollywood: ['charlie-chaplin', 'hitchcock', 'golden-age-hollywood'],
  jesus: [
    'peter-apostle', 'andrew-apostle', 'james-zebedee', 'john-apostle', 'philip-apostle',
    'bartholomew-apostle', 'matthew-apostle', 'thomas-apostle', 'james-alphaeus',
    'thaddaeus-apostle', 'simon-zealot', 'judas-iscariot', 'paul-apostle', 'mary-mother',
    'joseph-father', 'john-baptist', 'augustus', 'tiberius', 'pontius-pilate', 'herod-great',
    'caesar', 'roman',
  ],
  muhammad: ['abu-bakr', 'umar', 'byzantine-early', 'byzantine'],
  caesar: ['augustus', 'cleopatra', 'roman', 'jesus'],
  augustus: ['caesar', 'roman', 'jesus', 'tiberius'],
  buddha: ['confucius', 'alexander-g'],
  socrates: ['plato', 'aristotle', 'ancient-philosophy'],
  plato: ['socrates', 'aristotle', 'ancient-philosophy'],
  aristotle: ['plato', 'socrates', 'alexander-g'],
}

function parseArgs(argv) {
  const out = { dryRun: false, limit: Infinity, delayMs: 900, perAnchor: 12 }
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--dry-run') out.dryRun = true
    else if (a === '--limit') out.limit = Number.parseInt(argv[++i], 10)
    else if (a === '--delay-ms') out.delayMs = Number.parseInt(argv[++i], 10)
    else if (a === '--per-anchor') out.perAnchor = Number.parseInt(argv[++i], 10)
  }
  return out
}

function normalizeQid(wid) {
  const match = String(wid ?? '').match(/^(Q\d+)/i)
  return match ? match[1].toUpperCase() : null
}

function qidFromUri(uri) {
  if (!uri) return null
  const match = String(uri).match(/(Q\d+)$/i)
  return match ? match[1].toUpperCase() : null
}

function parseWikidataYear(raw) {
  if (!raw) return null
  const match = String(raw).match(/^([+-])(\d+)-/)
  if (!match) return null
  const year = Number.parseInt(match[2], 10)
  if (!Number.isFinite(year)) return null
  return match[1] === '-' ? -year : year
}

function firstYear(...values) {
  for (const v of values) {
    const y = parseWikidataYear(v)
    if (y != null) return y
  }
  return null
}

function slugify(title, qid) {
  const base = String(title)
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return base || qid.toLowerCase()
}

function genericRelatedQuery(parentQid, limit) {
  return `
SELECT ?item ?itemLabel ?birth ?death ?inception ?dissolved ?startTime ?endTime WHERE {
  {
    ?item wdt:P31/wdt:P279* wd:Q5 .
    {
      ?item ?link wd:${parentQid} .
      FILTER(?link IN (wdt:P22, wdt:P25, wdt:P26, wdt:P40, wdt:P737, wdt:P802, wdt:P3342))
    } UNION {
      wd:${parentQid} ?link ?item .
      FILTER(?link IN (wdt:P22, wdt:P25, wdt:P26, wdt:P40, wdt:P737, wdt:P802, wdt:P3342))
    } UNION {
      ?item ?link wd:${parentQid} .
      FILTER(?link IN (wdt:P136, wdt:P361, wdt:P921, wdt:P710, wdt:P463))
    }
  } UNION { ?item wdt:P361 wd:${parentQid} . }
  UNION { wd:${parentQid} wdt:P527 ?item . }
  UNION { ?item wdt:P710 wd:${parentQid} . }
  UNION { ?item wdt:P749 wd:${parentQid} . }
  UNION { wd:${parentQid} wdt:P135 ?item . }
  UNION { wd:${parentQid} wdt:P737 ?item . ?item wdt:P31/wdt:P279* wd:Q5 . }
  UNION { ?item wdt:P737 wd:${parentQid} . ?item wdt:P31/wdt:P279* wd:Q5 . }
  UNION { wd:${parentQid} wdt:P3342 ?item . ?item wdt:P31/wdt:P279* wd:Q5 . }
  UNION { ?item wdt:P3342 wd:${parentQid} . ?item wdt:P31/wdt:P279* wd:Q5 . }
  OPTIONAL { ?item wdt:P569 ?birth }
  OPTIONAL { ?item wdt:P570 ?death }
  OPTIONAL { ?item wdt:P571 ?inception }
  OPTIONAL { ?item wdt:P576 ?dissolved }
  OPTIONAL { ?item wdt:P580 ?startTime }
  OPTIONAL { ?item wdt:P582 ?endTime }
  FILTER(BOUND(?birth) || BOUND(?death) || BOUND(?inception) || BOUND(?dissolved) || BOUND(?startTime) || BOUND(?endTime))
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT ${limit}
`.trim()
}

async function runSparql(query, timeoutMs = 12000) {
  const url = `${WIKIDATA_SPARQL}?format=json&query=${encodeURIComponent(query)}`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/sparql-results+json',
        'User-Agent': 'time-timeline/0.1 (default-visible relations import)',
      },
    })
    if (res.status === 429) throw new Error('429')
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const json = await res.json()
    const bindings = json.results?.bindings ?? []
    return bindings.map((row) => {
      const out = {}
      for (const [key, val] of Object.entries(row)) out[key] = val.value ?? ''
      return out
    })
  } finally {
    clearTimeout(timer)
  }
}

function bindingsToItems(rows) {
  const byItem = new Map()
  for (const row of rows) {
    const qid = qidFromUri(row.item)
    if (!qid) continue
    const birth = parseWikidataYear(row.birth)
    const death = parseWikidataYear(row.death)
    const inception = parseWikidataYear(row.inception)
    const dissolved = parseWikidataYear(row.dissolved)
    const startTime = parseWikidataYear(row.startTime)
    const time_start =
      firstYear(row.birth, row.inception, row.startTime) ??
      firstYear(row.death, row.dissolved, row.endTime)
    let time_end = firstYear(row.death, row.dissolved, row.endTime) ?? PRESENT_YEAR
    if (time_start == null) continue
    if (time_end < time_start) time_end = time_start
    if (time_end < VIEWPORT.timeMin || time_start > VIEWPORT.timeMax) continue
    const item = byItem.get(qid) ?? {
      qid,
      title: row.itemLabel || qid,
      time_start,
      time_end,
      entityType: birth != null || death != null ? 'person' : 'entity',
    }
    byItem.set(qid, item)
  }
  return [...byItem.values()]
}

function lodTierForItem(item, parentRow) {
  const parentTier = parentRow[5]
  const parentCategory = parentRow[6]
  if (item.entityType === 'person') return 'tier_5_human'
  if (parentCategory === 'art' || parentCategory === 'music' || parentCategory === 'film') {
    return 'tier_4_cultural'
  }
  if (parentTier === 'tier_3_era') return 'tier_3_era'
  return parentTier
}

function categoryForItem(item, parentRow) {
  if (item.entityType === 'person') return 'person'
  return parentRow[6] || 'history'
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

function sqlEscape(s) {
  return String(s).replace(/'/g, "''")
}

function writeGeneratedCatalog(rows) {
  const lines = rows.map(
    ([slug, entityType, title, start, end, tier, category, wid, facet]) => {
      const facetPart = facet ? `, '${facet}'` : ''
      return `  ['${sqlEscape(slug)}', '${entityType}', '${sqlEscape(title)}', ${start}, ${end}, '${tier}', '${category}', '${wid}'${facetPart}]`
    },
  )
  const body = `/** Auto-generated by scripts/import-default-visible-relations.mjs — do not edit by hand. */
export const RELATIONS_GENERATED_CATALOG = [
${lines.join(',\n')},
]
`
  writeFileSync(join(root, 'scripts/catalog-relations-generated.mjs'), body)
}

const args = parseArgs(process.argv)
const catalog = JSON.parse(readFileSync(join(root, 'src/data/demo-catalog.json'), 'utf8'))

const slugByQid = new Map()
const existingSlugs = new Set()
for (const row of catalog) {
  existingSlugs.add(row[0])
  const qid = normalizeQid(row[7])
  if (qid) slugByQid.set(qid, row[0])
}

const anchors = catalog.filter(
  (row) =>
    DEFAULT_VISIBLE_TIERS.has(row[5]) &&
    normalizeQid(row[7]) &&
    !String(row[7]).startsWith('FT:'),
)

const toProcess = anchors.slice(0, Number.isFinite(args.limit) ? args.limit : anchors.length)
console.log(
  `[time] Import relations for ${toProcess.length}/${anchors.length} default-visible anchors (delay ${args.delayMs}ms, ${args.perAnchor}/anchor)`,
)

const newRows = []
const relationsByAnchor = { ...RELATED_SLUGS_BY_SLUG }
const usedSlugs = new Set(existingSlugs)

let fetched = 0
let added = 0
let errors = 0

for (const anchor of toProcess) {
  const anchorSlug = anchor[0]
  const anchorQid = normalizeQid(anchor[7])
  const relatedSlugs = new Set(relationsByAnchor[anchorSlug] ?? [])

  for (const slug of RELATED_SLUGS_BY_SLUG[anchorSlug] ?? []) {
    relatedSlugs.add(slug)
  }

  try {
    const rows = await runSparql(genericRelatedQuery(anchorQid, args.perAnchor))
    const items = bindingsToItems(rows)
    fetched += items.length

    for (const item of items) {
      if (item.qid === anchorQid) continue
      let slug = slugByQid.get(item.qid)
      if (!slug) {
        let candidate = slugify(item.title, item.qid)
        while (usedSlugs.has(candidate)) candidate = `${candidate}-${item.qid.toLowerCase()}`
        slug = candidate
        const tier = lodTierForItem(item, anchor)
        const category = categoryForItem(item, anchor)
        const entityType = item.entityType === 'person' ? 'person' : 'entity'
        newRows.push([
          slug,
          entityType,
          item.title,
          item.time_start,
          item.time_end,
          tier,
          category,
          item.qid,
        ])
        slugByQid.set(item.qid, slug)
        usedSlugs.add(slug)
        added++
      }
      relatedSlugs.add(slug)
    }
  } catch (err) {
    errors++
    if (String(err?.message ?? err).includes('429')) {
      console.warn(`[time] Rate limited at ${anchorSlug}, backing off 15s…`)
      await sleep(15_000)
    }
  }

  if (relatedSlugs.size) relationsByAnchor[anchorSlug] = [...relatedSlugs]
  await sleep(args.delayMs)
}

console.log(`[time] SPARQL items: ${fetched}, new catalog rows: ${added}, errors: ${errors}`)

if (!args.dryRun) {
  writeGeneratedCatalog(newRows)
  writeFileSync(
    join(root, 'src/data/relations-by-anchor-slug.json'),
    `${JSON.stringify(relationsByAnchor, null, 2)}\n`,
  )
  console.log(`[time] Wrote ${newRows.length} rows → catalog-relations-generated.mjs`)
  console.log(`[time] Wrote relations-by-anchor-slug.json (${Object.keys(relationsByAnchor).length} anchors)`)
} else {
  console.log('[time] Dry run — no files written')
}
