import type { TimelineNode, LodTier } from './types/timeline'

const WIKIDATA_API = 'https://www.wikidata.org/w/api.php'

function parseWikidataYear(time: string | undefined): number | null {
  if (!time) return null
  const match = time.match(/^([+-])(\d+)-/)
  if (!match) return null
  const year = Number.parseInt(match[2], 10)
  if (!Number.isFinite(year)) return null
  return match[1] === '-' ? -year : year
}

interface WikidataSearchItem {
  id: string
  label?: string
  description?: string
}

export async function searchWikidata(query: string): Promise<TimelineNode[]> {
  const trimmed = query.trim()
  if (trimmed.length < 2) return []

  try {
    // 1. Search for matching QIDs
    const searchUrl = new URL(WIKIDATA_API)
    searchUrl.searchParams.set('action', 'wbsearchentities')
    searchUrl.searchParams.set('search', trimmed)
    searchUrl.searchParams.set('language', 'en')
    searchUrl.searchParams.set('format', 'json')
    searchUrl.searchParams.set('limit', '5')
    searchUrl.searchParams.set('origin', '*')

    const searchRes = await fetch(searchUrl.toString(), {
      headers: { Accept: 'application/json', 'User-Agent': 'time.typology.network/1.0' },
    })
    if (!searchRes.ok) return []

    const searchJson = (await searchRes.json()) as { search?: WikidataSearchItem[] }
    const results = searchJson.search ?? []
    const qids = results.map((r) => r.id).filter((id) => /^Q\d+/i.test(id))
    if (qids.length === 0) return []

    // 2. Fetch full entity claims for these QIDs to extract dates
    const getUrl = new URL(WIKIDATA_API)
    getUrl.searchParams.set('action', 'wbgetentities')
    getUrl.searchParams.set('ids', qids.join('|'))
    getUrl.searchParams.set('format', 'json')
    getUrl.searchParams.set('props', 'claims|labels|descriptions')
    getUrl.searchParams.set('languages', 'en')
    getUrl.searchParams.set('origin', '*')

    const getRes = await fetch(getUrl.toString(), {
      headers: { Accept: 'application/json', 'User-Agent': 'time.typology.network/1.0' },
    })
    if (!getRes.ok) return []

    const getJson = (await getRes.json()) as {
      entities?: Record<string, {
        id: string
        labels?: { en?: { value: string } }
        descriptions?: { en?: { value: string } }
        claims?: Record<string, Array<{
          mainsnak: {
            snaktype?: string
            datavalue?: { type?: string; value?: { time?: string } }
          }
        }>>
      }>
    }

    const entities = getJson.entities ?? {}
    const nodes: TimelineNode[] = []

    for (const qid of qids) {
      const entity = entities[qid]
      if (!entity) continue

      // Try to find birth (P569) / death (P570) or inception (P571) / dissolved (P576)
      let startYear: number | null = null
      let endYear: number | null = null
      let isPerson = false

      // Check birth/death (P569/P570)
      const birthClaim = entity.claims?.P569?.[0]?.mainsnak
      const deathClaim = entity.claims?.P570?.[0]?.mainsnak
      if (birthClaim?.snaktype === 'value' && birthClaim.datavalue?.type === 'time') {
        startYear = parseWikidataYear(birthClaim.datavalue.value?.time)
        isPerson = true
      }
      if (deathClaim?.snaktype === 'value' && deathClaim.datavalue?.type === 'time') {
        endYear = parseWikidataYear(deathClaim.datavalue.value?.time)
        isPerson = true
      }

      // Check inception/dissolved (P571/P576) if not a person
      if (startYear == null) {
        const inceptionClaim = entity.claims?.P571?.[0]?.mainsnak
        const dissolvedClaim = entity.claims?.P576?.[0]?.mainsnak
        if (inceptionClaim?.snaktype === 'value' && inceptionClaim.datavalue?.type === 'time') {
          startYear = parseWikidataYear(inceptionClaim.datavalue.value?.time)
        }
        if (dissolvedClaim?.snaktype === 'value' && dissolvedClaim.datavalue?.type === 'time') {
          endYear = parseWikidataYear(dissolvedClaim.datavalue.value?.time)
        }
      }

      // Skip entities that have no start dates
      if (startYear == null) continue

      const label = entity.labels?.en?.value ?? results.find((r) => r.id === qid)?.label ?? qid
      const description = entity.descriptions?.en?.value ?? results.find((r) => r.id === qid)?.description ?? ''
      const finalEndYear = endYear ?? 2026 // Default to present if ongoing

      // Determine LOD tier based on entity type
      let lod_tier: LodTier = 'tier_13_misc'
      if (isPerson) {
        lod_tier = 'tier_5_human'
      } else if (description.toLowerCase().includes('empire') || description.toLowerCase().includes('kingdom') || description.toLowerCase().includes('dynasty')) {
        lod_tier = 'tier_3_era'
      } else if (description.toLowerCase().includes('movement') || description.toLowerCase().includes('style') || description.toLowerCase().includes('culture')) {
        lod_tier = 'tier_4_cultural'
      } else if (description.toLowerCase().includes('science') || description.toLowerCase().includes('invention') || description.toLowerCase().includes('theory')) {
        lod_tier = 'tier_6_science'
      } else if (description.toLowerCase().includes('company') || description.toLowerCase().includes('enterprise') || description.toLowerCase().includes('market')) {
        lod_tier = 'tier_7_economy'
      }

      nodes.push({
        id: `wd-search-${qid}`,
        mesh_source: 'global',
        owner_id: null,
        entity_type: isPerson ? 'person' : 'entity',
        title: label,
        time_start: startYear,
        time_end: Math.max(startYear, finalEndYear),
        lod_tier,
        metadata: {
          category: isPerson ? 'person' : 'entity',
          description,
          wikidataSearch: true,
          demo: false,
        },
        wikidata_id: qid,
      })
    }

    return nodes
  } catch (err) {
    console.error('searchWikidata failed:', err)
    return []
  }
}
