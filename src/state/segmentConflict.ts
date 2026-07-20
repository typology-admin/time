import type { TimelineNode } from '../data/types/timeline'
import { demoSlugFromNodeId } from './segmentUnderlay'

/** Curated wars / conflicts — crossed-swords marker on the timeline. */
export const WAR_DEMO_SLUGS = new Set([
  'ww1',
  'ww2',
  'cold-war',
  'american-civil',
  'napoleonic',
  'hundred-years',
  'italian-wars',
  'thirty-years-war',
  'seven-years-war',
  'korean-war',
  'vietnam-war',
  'war-terror',
  'crusades',
  'waterloo-battle',
  'd-day',
])

/** Pandemics, extinctions, and major disasters — explosion / blast marker. */
export const CATASTROPHE_DEMO_SLUGS = new Set([
  'black-death',
  'black-death-health',
  'covid',
  '1918-flu',
  'cholera-pandemics',
  'hiv-aids',
  'permian-triassic',
  'kpg',
  'sixth-extinction',
  '911-attacks',
])

export type SegmentConflictKind = 'war' | 'catastrophe' | null

function titleLooksLikeWar(title: string): boolean {
  return /\b(war|wars|battle|siege|invasion|crusade|revolution)\b/i.test(title)
}

function titleLooksLikeCatastrophe(title: string): boolean {
  return /\b(pandemic|plague|epidemic|extinction|disaster|catastrophe|eruption|earthquake|famine)\b/i.test(
    title,
  )
}

export function segmentConflictKind(node: TimelineNode): SegmentConflictKind {
  const role = node.metadata?.conflictKind
  if (role === 'war' || role === 'catastrophe') return role
  const slug = demoSlugFromNodeId(node.id)
  if (slug && WAR_DEMO_SLUGS.has(slug)) return 'war'
  if (slug && CATASTROPHE_DEMO_SLUGS.has(slug)) return 'catastrophe'
  const category = String(node.metadata?.category ?? '')
  if (category === 'epidemiology' || category === 'geology') {
    if (titleLooksLikeCatastrophe(node.title)) return 'catastrophe'
  }
  if (
    (category === 'history' || category === 'geopolitics') &&
    titleLooksLikeWar(node.title)
  ) {
    return 'war'
  }
  if (titleLooksLikeCatastrophe(node.title) && node.lod_tier === 'tier_9_health') {
    return 'catastrophe'
  }
  return null
}
