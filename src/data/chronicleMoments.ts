import { DEMO_TIMELINE_NODES, loadDemoCatalog } from './demoNodes'
import {
  getStaticSegmentDetails,
  hasDefensibleDetailSpan,
  isPointDetailEvent,
  segmentDetailSlug,
  type SegmentDetailEvent,
  type SegmentDetailKind,
} from './segmentDetails'
import type { TimelineNode } from './types/timeline'
import { presentCalendarYear } from '../state/presentTime'

export type ChronicleMomentKind =
  | 'birth'
  | 'death'
  | 'start'
  | 'end'
  | 'published'
  | 'composed'
  | 'created'
  | 'event'

export type ChronicleDatePrecision = 'day' | 'year'

export type ChronicleMomentSource = 'catalog' | 'wikipedia'

export interface ChronicleMoment {
  /** Stable id for share links (`cid` hash param). */
  id: string
  parentId: string
  parentTitle: string
  detailId: string | null
  /** Timeline node to focus (parent or detail child). */
  nodeId: string
  title: string
  year: number
  month: number | null
  day: number | null
  precision: ChronicleDatePrecision
  kind: ChronicleMomentKind
  wikidata_id: string | null
  source?: ChronicleMomentSource
  /** Demo-catalog node when this moment maps to an on-mesh segment. */
  catalogNodeId?: string | null
  description?: string | null
  wikipediaTitle?: string | null
  wikipediaUrl?: string | null
  thumbnailUrl?: string | null
}

interface PreciseDateRow {
  nodeId: string
  momentKey: string
  month: number
  day: number
}

const PRECISE_BY_NODE_MOMENT = new Map<string, { month: number; day: number }>()

let preciseDatesPromise: Promise<void> | null = null

function loadPreciseDates(): Promise<void> {
  if (!preciseDatesPromise) {
    preciseDatesPromise = import('./chronicle-precise-dates.json').then((mod) => {
      for (const row of mod.default as PreciseDateRow[]) {
        PRECISE_BY_NODE_MOMENT.set(`${row.nodeId}::${row.momentKey}`, { month: row.month, day: row.day })
      }
    })
  }
  return preciseDatesPromise
}

function resolveMomentKey(
  detailId: string | null,
  kind: ChronicleMomentKind,
  mainPoint = false,
): string {
  if (detailId) return detailId
  if (mainPoint) return 'main'
  return kind
}

function applyPrecision(
  nodeId: string,
  detailId: string | null,
  kind: ChronicleMomentKind,
  mainPoint = false,
): Pick<ChronicleMoment, 'month' | 'day' | 'precision'> {
  const precise = PRECISE_BY_NODE_MOMENT.get(`${nodeId}::${resolveMomentKey(detailId, kind, mainPoint)}`)
  if (precise) {
    return { month: precise.month, day: precise.day, precision: 'day' }
  }
  return { month: null, day: null, precision: 'year' }
}

function isPointSpan(start: number, end: number): boolean {
  return Math.abs(end - start) < 0.5
}

function inferKindFromTitle(title: string, detailKind?: SegmentDetailKind): ChronicleMomentKind {
  const lower = title.toLowerCase()
  if (detailKind === 'birth' || lower.includes('born') || lower.startsWith('birth')) return 'birth'
  if (detailKind === 'death' || lower.includes('died') || lower.includes('death')) return 'death'
  if (detailKind === 'publication' || detailKind === 'work') {
    if (lower.includes('composed') || lower.includes(' — ')) return 'composed'
    return 'published'
  }
  if (lower.includes('published') || lower.includes('publication')) return 'published'
  if (lower.includes('composed') || lower.includes('composition')) return 'composed'
  if (lower.startsWith('start:')) return 'start'
  if (lower.startsWith('end:')) return 'end'
  return 'event'
}

function kindForParentBoundary(
  node: TimelineNode,
  boundary: 'start' | 'end',
): ChronicleMomentKind {
  if (node.entity_type === 'person') {
    return boundary === 'start' ? 'birth' : 'death'
  }
  return boundary
}

function momentFromBoundary(
  node: TimelineNode,
  boundary: 'start' | 'end',
): ChronicleMoment | null {
  const year = boundary === 'start' ? node.time_start : node.time_end
  if (!Number.isFinite(year)) return null
  if (boundary === 'end' && node.entity_type === 'person' && year >= presentCalendarYear() - 1) return null
  const kind = kindForParentBoundary(node, boundary)
  const nodeId = node.id
  const precision = applyPrecision(nodeId, null, kind)
  const title =
    kind === 'birth'
      ? `${node.title} born`
      : kind === 'death'
        ? `${node.title} died`
        : kind === 'start'
          ? `${node.title} began`
          : `${node.title} ended`
  return {
    id: `${node.id}::${kind}`,
    parentId: node.id,
    parentTitle: node.title,
    detailId: null,
    nodeId,
    title,
    year,
    kind,
    wikidata_id: node.wikidata_id,
    ...precision,
  }
}

function momentFromDetail(parent: TimelineNode, detail: SegmentDetailEvent): ChronicleMoment | null {
  if (!hasDefensibleDetailSpan(detail, parent)) return null
  const point = isPointDetailEvent(detail)
  const year = point ? detail.time_start : detail.time_start
  const kind = inferKindFromTitle(detail.title, detail.kind)
  const nodeId = `${parent.id}--detail-${detail.id}`
  return {
    id: `${parent.id}::${detail.id}`,
    parentId: parent.id,
    parentTitle: parent.title,
    detailId: detail.id,
    nodeId,
    title: detail.title,
    year,
    kind,
    wikidata_id: detail.relatedQid ?? null,
    ...applyPrecision(nodeId, detail.id, kind),
  }
}

function momentsForParent(node: TimelineNode): ChronicleMoment[] {
  if (node.metadata?.isDetail === true || node.metadata?.isCollectionExpand === true) return []

  const out: ChronicleMoment[] = []

  if (isPointSpan(node.time_start, node.time_end)) {
    const kind = inferKindFromTitle(node.title)
    const precision = applyPrecision(node.id, null, kind, true)
    out.push({
      id: `${node.id}::main`,
      parentId: node.id,
      parentTitle: node.title,
      detailId: null,
      nodeId: node.id,
      title: node.title,
      year: node.time_start,
      kind,
      wikidata_id: node.wikidata_id,
      ...precision,
    })
  } else {
    const start = momentFromBoundary(node, 'start')
    const end = momentFromBoundary(node, 'end')
    if (start) out.push(start)
    if (end && end.year !== start?.year) out.push(end)
  }

  for (const detail of getStaticSegmentDetails(node)) {
    const moment = momentFromDetail(node, detail)
    if (moment) out.push(moment)
  }

  const terms = node.metadata?.terms
  if (Array.isArray(terms)) {
    terms.forEach((entry, index) => {
      if (entry == null || typeof entry !== 'object') return
      const term = entry as { start?: number; end?: number; label?: string; title?: string }
      if (typeof term.start !== 'number' || typeof term.end !== 'number') return
      const label =
        typeof term.label === 'string' && term.label.length > 0
          ? term.label
          : typeof term.title === 'string' && term.title.length > 0
            ? term.title
            : 'Term in office'
      const detailId = `term-${index}`
      const nodeId = `${node.id}--detail-${detailId}`
      if (isPointSpan(term.start, term.end)) {
        out.push({
          id: `${node.id}::${detailId}`,
          parentId: node.id,
          parentTitle: node.title,
          detailId,
          nodeId,
          title: label,
          year: term.start,
          kind: 'event',
          wikidata_id: null,
          ...applyPrecision(nodeId, detailId, 'event'),
        })
      } else {
        const startMoment: ChronicleMoment = {
          id: `${node.id}::${detailId}-start`,
          parentId: node.id,
          parentTitle: node.title,
          detailId,
          nodeId,
          title: `${label} began`,
          year: term.start,
          kind: 'start',
          wikidata_id: null,
          ...applyPrecision(nodeId, `${detailId}-start`, 'start'),
        }
        const endMoment: ChronicleMoment = {
          id: `${node.id}::${detailId}-end`,
          parentId: node.id,
          parentTitle: node.title,
          detailId,
          nodeId,
          title: `${label} ended`,
          year: term.end,
          kind: 'end',
          wikidata_id: null,
          ...applyPrecision(nodeId, `${detailId}-end`, 'end'),
        }
        out.push(startMoment, endMoment)
      }
    })
  }

  return out
}

let cachedIndex: ChronicleMoment[] | null = null

export async function allChronicleMoments(): Promise<ChronicleMoment[]> {
  if (cachedIndex) return cachedIndex
  await Promise.all([loadDemoCatalog(), loadPreciseDates()])
  const byId = new Map<string, ChronicleMoment>()
  for (const node of DEMO_TIMELINE_NODES) {
    for (const moment of momentsForParent(node)) {
      byId.set(moment.id, moment)
    }
  }
  cachedIndex = [...byId.values()]
  return cachedIndex
}

export interface ChronicleAnchor {
  calendarYear: number
  month: number
  day: number
  anchorYear: number
}

export async function chronicleMomentsForAnchor(anchor: ChronicleAnchor, limit = 12): Promise<ChronicleMoment[]> {
  const moments = await allChronicleMoments()
  return moments
    .map((moment) => {
      if (moment.precision !== 'day' || moment.month == null || moment.day == null) {
        return { moment, score: -1 }
      }
      const momentYear = Math.round(moment.year)
      if (momentYear !== anchor.calendarYear) return { moment, score: -1 }
      if (moment.month !== anchor.month || moment.day !== anchor.day) {
        return { moment, score: -1 }
      }
      return { moment, score: 100 + kindBoost(moment.kind) }
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.moment.title.localeCompare(b.moment.title))
    .slice(0, limit)
    .map(({ moment }) => moment)
}

function kindBoost(kind: ChronicleMomentKind): number {
  switch (kind) {
    case 'birth':
    case 'death':
      return 12
    case 'published':
    case 'composed':
    case 'created':
      return 10
    case 'start':
    case 'end':
      return 6
    default:
      return 4
  }
}

let runtimeMomentRegistry = new Map<string, ChronicleMoment>()

export function findCatalogNodeByWikidataId(qid: string | null | undefined): TimelineNode | null {
  const norm = qid?.match(/^(Q\d+)/i)?.[1]?.toUpperCase()
  if (!norm) return null
  return DEMO_TIMELINE_NODES.find((node) => node.wikidata_id?.match(/^(Q\d+)/i)?.[1]?.toUpperCase() === norm) ?? null
}

export function registerChronicleMoments(moments: ChronicleMoment[]): void {
  runtimeMomentRegistry = new Map(moments.map((moment) => [moment.id, moment]))
}

export function findChronicleMomentById(id: string | null | undefined): ChronicleMoment | null {
  if (!id) return null
  return runtimeMomentRegistry.get(id) ?? null
}

export function chronicleMomentLabel(
  moment: ChronicleMoment,
  labels: Record<ChronicleMomentKind, string>,
): string {
  const kindLabel = labels[moment.kind]
  if (moment.precision === 'day' && moment.month != null && moment.day != null) {
    return `${kindLabel} · ${moment.title}`
  }
  return `${kindLabel} · ${moment.title}`
}

/** Resolve parent slug for debugging / build scripts. */
export function chronicleMomentParentSlug(moment: ChronicleMoment): string | null {
  const parent = DEMO_TIMELINE_NODES.find((n) => n.id === moment.parentId)
  return parent ? segmentDetailSlug(parent) : null
}
