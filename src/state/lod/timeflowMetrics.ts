import type { TimelineNode } from '../../data/types/timeline'
import { peakFlowThicknessPx } from '../../data/timeflowSeries'

// Historical population estimates for empires (in millions) — static fallback
const EMPIRE_POPULATIONS: Record<string, number> = {
  Q2277: 70,
  Q12597: 110,
  Q12560: 30,
  Q389688: 50,
  Q13401: 58,
  Q36710: 1.5,
  Q5832: 0.5,
  Q12053165: 4.0,
  Q8686: 412,
  Q83203: 50,
  Q8733: 450,
  Q12548: 25,
  Q27178: 15,
  Q28573: 12,
  Q25579: 6,
  Q28453: 20,
}

const COMPANY_VALUATIONS: Record<string, number> = {
  Q2283: 3200,
  Q312: 3300,
  Q95: 2200,
  Q37156: 2000,
  Q11398: 3000,
  Q858349: 2000,
  Q380: 1200,
  Q478214: 600,
  Q160270: 7900,
  Q1322239: 6500,
  Q1411210: 4300,
  Q229210: 1200,
}

function staticEmpireThickness(node: TimelineNode): number | null {
  const wikidataId = node.wikidata_id?.toUpperCase() ?? ''
  const titleLower = node.title.toLowerCase()
  const category = String(node.metadata?.category ?? '').toLowerCase()

  const isEmpire =
    titleLower.includes('empire') ||
    titleLower.includes('dynasty') ||
    node.lod_tier === 'tier_3_era' ||
    category.includes('empire')

  if (!isEmpire) return null

  let pop = 0.5
  if (wikidataId && EMPIRE_POPULATIONS[wikidataId]) {
    pop = EMPIRE_POPULATIONS[wikidataId]
  } else if (titleLower.includes('roman')) pop = 70
  else if (titleLower.includes('mongol')) pop = 110
  else if (titleLower.includes('han')) pop = 58
  else if (titleLower.includes('british')) pop = 400
  else if (titleLower.includes('qing')) pop = 450
  else if (titleLower.includes('ottoman')) pop = 30
  else if (titleLower.includes('persian') || titleLower.includes('achaemenid')) pop = 50

  const minPop = 0.5
  const maxPop = 450
  const logMin = Math.log(minPop)
  const logMax = Math.log(maxPop)
  const logVal = Math.log(Math.max(minPop, Math.min(maxPop, pop)))
  const ratio = (logVal - logMin) / (logMax - logMin)
  return Math.round(14 + ratio * 14)
}

function staticCompanyThickness(node: TimelineNode): number | null {
  const wikidataId = node.wikidata_id?.toUpperCase() ?? ''
  const titleLower = node.title.toLowerCase()
  const category = String(node.metadata?.category ?? '').toLowerCase()

  const isCompany =
    category === 'company' ||
    category.includes('corporation') ||
    node.lod_tier === 'tier_7_economy' ||
    titleLower.includes('microsoft') ||
    titleLower.includes('apple') ||
    titleLower.includes('amazon') ||
    titleLower.includes('google')

  if (!isCompany) return null

  let val = 1.0
  if (wikidataId && COMPANY_VALUATIONS[wikidataId]) {
    val = COMPANY_VALUATIONS[wikidataId]
  } else if (titleLower.includes('microsoft')) val = 3200
  else if (titleLower.includes('apple')) val = 3300
  else if (titleLower.includes('google') || titleLower.includes('alphabet')) val = 2200
  else if (titleLower.includes('amazon')) val = 2000
  else if (titleLower.includes('nvidia')) val = 3000
  else if (titleLower.includes('dutch east india')) val = 7900

  const minVal = 1
  const maxVal = 8000
  const logMin = Math.log(minVal)
  const logMax = Math.log(maxVal)
  const logVal = Math.log(Math.max(minVal, Math.min(maxVal, val)))
  const ratio = (logVal - logMin) / (logMax - logMin)
  return Math.round(14 + ratio * 14)
}

function staticCulturalThickness(node: TimelineNode): number | null {
  const category = String(node.metadata?.category ?? '').toLowerCase()
  const isCulturalOrScientific =
    node.lod_tier === 'tier_4_cultural' ||
    node.lod_tier === 'tier_6_science' ||
    category === 'movement' ||
    category === 'style'

  if (!isCulturalOrScientific) return null
  const details = node.metadata?.details as unknown[] | undefined
  const worksCount = Array.isArray(details) ? details.length : 0
  if (worksCount <= 0) return null
  const ratio = Math.min(worksCount, 15) / 15
  return Math.round(14 + ratio * 14)
}

/**
 * Lane packing height — uses peak thickness from a timeflow series when available.
 */
export function getSegmentThickness(node: TimelineNode): number {
  if (node.metadata?.isDetail === true) return 11

  const flowPeak = peakFlowThicknessPx(node)
  if (flowPeak != null) return flowPeak

  return (
    staticEmpireThickness(node) ??
    staticCompanyThickness(node) ??
    staticCulturalThickness(node) ??
    16
  )
}
