import type { LodTier } from '../../data/types/timeline'
import { LOD_LABELS } from '../../state/lod/tiers'
import { useTimelineData } from '../../state/hooks/useTimelineData'
import { useZoomState } from '../../state/hooks/useZoomState'
import { TimelineCanvas } from '../canvas/TimelineCanvas'

export function TimelineShell() {
  const { zoom, setZoomLevel } = useZoomState()
  const { nodes, loading, error } = useTimelineData(zoom)
  const lodLabel = formatLodLabel(zoom.activeLodTiers)
  const statusSuffix = loading
    ? ' · loading'
    : error
      ? ` · ${error}`
      : !loading && nodes.length === 0
        ? ' · no events in this range'
        : null

  return (
    <div className="timeline-shell">
      <header className="timeline-chrome">
        <h1 className="timeline-title">time</h1>
        <p className="timeline-meta">
          {lodLabel} · {zoom.scaleMode} scale ·{' '}
          {formatYears(zoom.viewport.timeMin)} — {formatYears(zoom.viewport.timeMax)}
          {statusSuffix}
        </p>
        <label className="timeline-zoom">
          <span>Zoom</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.001}
            value={zoom.level}
            onChange={(e) => setZoomLevel(Number(e.target.value))}
          />
        </label>
      </header>
      <TimelineCanvas nodes={nodes} viewport={zoom.viewport} scaleMode={zoom.scaleMode} />
    </div>
  )
}

function formatLodLabel(tiers: LodTier[]): string {
  if (tiers.length <= 1) return LOD_LABELS[tiers[0]]
  return `${LOD_LABELS[tiers[0]]} +${tiers.length - 1} finer`
}

function formatYears(y: number): string {
  if (Math.abs(y) >= 1_000_000) return `${(y / 1_000_000).toFixed(1)}M y`
  if (Math.abs(y) >= 1_000) return `${(y / 1_000).toFixed(0)}k y`
  return `${Math.round(y)} y`
}
