/** How collection overlay segments are nested visually (topic-agnostic). */
export type CollectionGroupMode = 'organization' | 'country' | 'category' | 'container'

export interface CollectionGroupRef {
  id: string
  label: string
  qid?: string | null
}

export interface CollectionExpansionSummary {
  sourceId: string
  sourceTitle: string
  groupMode: CollectionGroupMode
  shownCount: number
  totalEstimate: number | null
  outerGroupCount: number
}

export const COLLECTION_GROUP_MODE_LABELS: Record<CollectionGroupMode, string> = {
  organization: 'Organization',
  country: 'Country / region',
  category: 'Type / category',
  container: 'Parent topic',
}

const LEGACY_GROUP_MODES: Record<string, CollectionGroupMode> = {
  band: 'organization',
  label: 'organization',
  subgenre: 'category',
  organization: 'organization',
  country: 'country',
  category: 'category',
  container: 'container',
}

export function normalizeCollectionGroupMode(mode: string | undefined): CollectionGroupMode {
  if (!mode) return 'organization'
  return LEGACY_GROUP_MODES[mode] ?? 'organization'
}

export function collectionGroupPath(
  metadata: Record<string, unknown> | undefined,
): CollectionGroupRef[] {
  const raw = metadata?.collectionGroupPath
  if (!Array.isArray(raw)) return []
  const out: CollectionGroupRef[] = []
  for (const entry of raw) {
    if (entry == null || typeof entry !== 'object') continue
    const e = entry as Record<string, unknown>
    const id = e.id
    const label = e.label
    if (typeof id !== 'string' || typeof label !== 'string') continue
    out.push({
      id,
      label,
      qid: typeof e.qid === 'string' ? e.qid : null,
    })
  }
  return out
}

export function outerGroupLabel(metadata: Record<string, unknown> | undefined): string | null {
  const path = collectionGroupPath(metadata)
  return path[0]?.label ?? null
}

export function innerGroupLabel(metadata: Record<string, unknown> | undefined): string | null {
  const path = collectionGroupPath(metadata)
  return path[1]?.label ?? null
}
