import type { TimelineNode, ViewportBounds } from '../../data/types/timeline'
import { getLocale, messagesFor } from '../../i18n'
import { interpolate } from '../../i18n/interpolate'
import { formatYearPlain } from '../../state/formatYear'

export interface SocialStoryIdea {
  headline: string
  subhead: string
  primary: TimelineNode
  companion: TimelineNode | null
  viewport: ViewportBounds
  overlapLabel: string
}

const CONTRAST_KEYWORDS = [
  'united states',
  'french revolution',
  'industrial revolution',
  'napoleon',
  'usa',
  'republic',
  'independence',
]

function overlaps(a: TimelineNode, b: TimelineNode): boolean {
  return a.time_start <= b.time_end && b.time_start <= a.time_end
}

function isInteractiveDetail(node: TimelineNode): boolean {
  return node.metadata?.isDetail === true || node.metadata?.isCollectionExpand === true
}

function storyViewport(primary: TimelineNode, companion: TimelineNode | null): ViewportBounds {
  if (!companion) {
    const span = Math.max(primary.time_end - primary.time_start, 1)
    const pad = span < 20 ? 6 : span < 120 ? 12 : Math.max(20, span * 0.16)
    return { timeMin: Math.round(primary.time_start - pad), timeMax: Math.round(primary.time_end + pad) }
  }
  const min = Math.min(primary.time_start, companion.time_start)
  const max = Math.max(primary.time_end, companion.time_end)
  const span = Math.max(max - min, 1)
  const pad = span < 20 ? 6 : span < 120 ? 12 : Math.max(20, span * 0.16)
  return { timeMin: Math.round(min - pad), timeMax: Math.round(max + pad) }
}

function overlapLabel(primary: TimelineNode, companion: TimelineNode | null): string {
  if (!companion) return `${formatYearPlain(primary.time_start)}–${formatYearPlain(primary.time_end)}`
  const start = Math.max(primary.time_start, companion.time_start)
  const end = Math.min(primary.time_end, companion.time_end)
  if (end <= start) return `${formatYearPlain(primary.time_start)}–${formatYearPlain(primary.time_end)}`
  if (Math.round(start) === Math.round(end)) return formatYearPlain(start)
  return `${formatYearPlain(start)}–${formatYearPlain(end)}`
}

function buildHeadline(primary: TimelineNode, companion: TimelineNode | null): string {
  if (!companion) {
    return `${primary.title} lasted from ${formatYearPlain(primary.time_start)} to ${formatYearPlain(primary.time_end)}?`
  }
  const primaryIsPerson = primary.entity_type === 'person'
  const companionStartsInside =
    companion.time_start >= primary.time_start && companion.time_start <= primary.time_end
  const companionEndsInside =
    companion.time_end >= primary.time_start && companion.time_end <= primary.time_end
  const primaryStartsInside =
    primary.time_start >= companion.time_start && primary.time_start <= companion.time_end

  if (primaryIsPerson && companionStartsInside) {
    return `${companion.title} began during ${primary.title}'s lifetime?`
  }
  if (primaryIsPerson && companionEndsInside) {
    return `${companion.title} ended during ${primary.title}'s lifetime?`
  }
  if (primaryStartsInside) {
    return `${companion.title} was already underway when ${primary.title} began?`
  }
  return `${companion.title} overlapped with ${primary.title}?`
}

function buildSubhead(primary: TimelineNode, companion: TimelineNode | null): string {
  const m = messagesFor(getLocale()).modals.socialStory
  if (!companion) {
    return interpolate(m.subheadSolo, { primary: primary.title })
  }
  return interpolate(m.subheadPair, {
    primary: primary.title,
    companion: companion.title,
  })
}

function titleContrastBoost(title: string): number {
  const lower = title.toLowerCase()
  if (lower.includes('united states founded')) return 40
  return CONTRAST_KEYWORDS.some((keyword) => lower.includes(keyword)) ? 18 : 0
}

function scoreCandidate(primary: TimelineNode, candidate: TimelineNode): number {
  let score = 0
  if (candidate.entity_type !== primary.entity_type) score += 24
  if (candidate.mesh_source !== primary.mesh_source) score += 4
  if (candidate.time_start >= primary.time_start && candidate.time_start <= primary.time_end) score += 18
  if (candidate.time_end >= primary.time_start && candidate.time_end <= primary.time_end) score += 12
  const union = Math.max(primary.time_end, candidate.time_end) - Math.min(primary.time_start, candidate.time_start)
  const overlap = Math.min(primary.time_end, candidate.time_end) - Math.max(primary.time_start, candidate.time_start)
  if (union > 0 && overlap > 0) score += (overlap / union) * 40
  if (candidate.title.length < 36) score += 4
  score += titleContrastBoost(candidate.title)
  if (primary.entity_type === 'person' && candidate.entity_type !== 'person') score += 10
  const candidatePointLike = Math.abs(candidate.time_end - candidate.time_start) <= 4
  if (primary.entity_type === 'person' && candidatePointLike) score += 12
  return score
}

export function buildSocialStoryIdeaForPair(
  primary: TimelineNode | null,
  companion: TimelineNode | null,
): SocialStoryIdea | null {
  if (!primary || isInteractiveDetail(primary) || (companion && isInteractiveDetail(companion))) return null
  return {
    headline: buildHeadline(primary, companion),
    subhead: buildSubhead(primary, companion),
    primary,
    companion,
    viewport: storyViewport(primary, companion),
    overlapLabel: overlapLabel(primary, companion),
  }
}

export function socialStoryCandidatesFor(
  selectedNode: TimelineNode | null,
  nodes: TimelineNode[],
): TimelineNode[] {
  if (!selectedNode || isInteractiveDetail(selectedNode)) return []
  return nodes
    .filter((node) => node.id !== selectedNode.id)
    .filter((node) => !isInteractiveDetail(node))
    .filter((node) => overlaps(selectedNode, node))
    .filter((node) => node.title !== selectedNode.title)
    .sort((a, b) => scoreCandidate(selectedNode, b) - scoreCandidate(selectedNode, a))
}

export function buildSocialStoryIdea(
  selectedNode: TimelineNode | null,
  nodes: TimelineNode[],
): SocialStoryIdea | null {
  if (!selectedNode || isInteractiveDetail(selectedNode)) return null

  const candidates = socialStoryCandidatesFor(selectedNode, nodes)
  let best: TimelineNode | null = null
  let bestScore = -1
  for (const node of candidates) {
    const score = scoreCandidate(selectedNode, node)
    if (score > bestScore) {
      best = node
      bestScore = score
    }
  }
  if (!best) return null

  return buildSocialStoryIdeaForPair(selectedNode, best)
}
