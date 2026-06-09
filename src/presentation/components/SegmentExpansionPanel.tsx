import type { CollectionExpansionSummary, CollectionGroupMode } from '../../data/types/collectionGroup'
import { COLLECTION_GROUP_MODE_LABELS } from '../../data/types/collectionGroup'
import type { TimelineNode } from '../../data/types/timeline'

interface SegmentExpansionPanelProps {
  node: TimelineNode | null
  detailExpanded: boolean
  collectionSourceId: string | null
  collectionSummary: CollectionExpansionSummary | null
  groupMode: CollectionGroupMode
  loadingDetails: boolean
  loadingCollection: boolean
  onExpandDetails: () => void
  onExpandCollection: () => void
  onClearCollection: () => void
  onGroupModeChange: (mode: CollectionGroupMode) => void
}

const GROUP_MODES: CollectionGroupMode[] = ['organization', 'country', 'category', 'container']

export function SegmentExpansionPanel({
  node,
  detailExpanded,
  collectionSourceId,
  collectionSummary,
  groupMode,
  loadingDetails,
  loadingCollection,
  onExpandDetails,
  onExpandCollection,
  onClearCollection,
  onGroupModeChange,
}: SegmentExpansionPanelProps) {
  if (!node || node.metadata?.isDetail === true || node.metadata?.isCollectionExpand === true) {
    return null
  }

  const collectionActive = collectionSourceId === node.id

  return (
    <div className="timeline-segment-expansion">
      <p className="timeline-segment-expansion-title">{node.title}</p>
      <p className="timeline-segment-expansion-hint">
        Double-click for details about this segment. Shift+double-click to load related segments
        grouped by organization, region, type, or parent topic (teams, companies, eras, laws, etc.).
      </p>

      <div className="timeline-segment-expansion-modes" role="group" aria-label="Group related by">
        {GROUP_MODES.map((mode) => (
          <button
            key={mode}
            type="button"
            className={`timeline-segment-expansion-mode${groupMode === mode ? ' is-active' : ''}`}
            onClick={() => onGroupModeChange(mode)}
          >
            {COLLECTION_GROUP_MODE_LABELS[mode]}
          </button>
        ))}
      </div>

      {collectionActive && collectionSummary ? (
        <p className="timeline-segment-expansion-summary">
          Showing {collectionSummary.shownCount}
          {collectionSummary.totalEstimate != null
            ? ` of ~${collectionSummary.totalEstimate}`
            : ''}{' '}
          related in this period · {collectionSummary.outerGroupCount}{' '}
          {COLLECTION_GROUP_MODE_LABELS[collectionSummary.groupMode].toLowerCase()}
          {collectionSummary.outerGroupCount === 1 ? '' : 's'}
        </p>
      ) : null}

      <div className="timeline-segment-expansion-actions">
        <button
          type="button"
          className="timeline-btn timeline-btn-small"
          disabled={loadingDetails || detailExpanded}
          onClick={onExpandDetails}
        >
          {loadingDetails ? 'Loading details…' : detailExpanded ? 'Details open' : 'Expand details'}
        </button>
        <button
          type="button"
          className="timeline-btn timeline-btn-small"
          disabled={loadingCollection}
          onClick={onExpandCollection}
        >
          {loadingCollection
            ? 'Loading related…'
            : collectionActive
              ? 'Refresh related'
              : 'Expand related'}
        </button>
        {collectionActive ? (
          <button
            type="button"
            className="timeline-btn timeline-btn-secondary timeline-btn-small"
            onClick={onClearCollection}
          >
            Clear related
          </button>
        ) : null}
      </div>
    </div>
  )
}
