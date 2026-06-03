import type { TimelineNode } from './types/timeline'
import { DEMO_TIMELINE_NODES } from './demoNodes'

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

function scoreTitle(title: string, query: string): number {
  const t = normalize(title)
  const q = normalize(query)
  if (!q) return 0
  if (t === q) return 100
  if (t.startsWith(q)) return 80
  if (t.includes(q)) return 60
  const words = q.split(/\s+/).filter(Boolean)
  if (words.length > 1 && words.every((w) => t.includes(w))) return 50
  return 0
}

function catalogForSearch(extraNodes: TimelineNode[]): TimelineNode[] {
  const byKey = new Map<string, TimelineNode>()
  for (const node of DEMO_TIMELINE_NODES) {
    byKey.set(node.wikidata_id ?? node.id, node)
  }
  for (const node of extraNodes) {
    byKey.set(node.wikidata_id ?? node.id, node)
  }
  return [...byKey.values()]
}

export function searchTimelineNodes(
  query: string,
  extraNodes: TimelineNode[] = [],
  limit = 12,
): TimelineNode[] {
  const q = query.trim()
  if (q.length < 2) return []

  return catalogForSearch(extraNodes)
    .map((node) => ({ node, score: scoreTitle(node.title, q) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.node.title.localeCompare(b.node.title))
    .slice(0, limit)
    .map((entry) => entry.node)
}
