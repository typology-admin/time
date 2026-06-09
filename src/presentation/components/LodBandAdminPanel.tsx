import { useEffect, useState } from 'react'
import type { LodBand } from '../../data/types/lodBand'
import type { LodTier } from '../../data/types/timeline'
import {
  adminUpdateLodBand,
  fetchAllLodBandsForAdmin,
} from '../../data/queries/fetchLodBands'

export function LodBandAdminPanel({ onChanged }: { onChanged?: () => void }) {
  const [bands, setBands] = useState<LodBand[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<LodTier | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const data = await fetchAllLodBandsForAdmin()
        if (!cancelled) setBands(data)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load LOD bands')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [])

  const toggleVisible = async (band: LodBand) => {
    setSavingId(band.id)
    setError(null)
    try {
      const updated = await adminUpdateLodBand(band.id, !band.default_visible)
      setBands((prev) => prev.map((b) => (b.id === updated.id ? updated : b)))
      onChanged?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed')
    } finally {
      setSavingId(null)
    }
  }

  if (loading) return <p className="timeline-editor-review-muted">Loading LOD bands…</p>
  if (error) return <p className="timeline-auth-error">{error}</p>

  return (
    <div className="timeline-lod-admin">
      <p className="timeline-lod-admin-hint">
        Toggle which scale bands are visible by default for all users. Hidden bands remain in the
        database and can be revealed via search.
      </p>
      <ul className="timeline-lod-admin-list">
        {[...bands]
          .sort((a, b) => a.scale_order - b.scale_order)
          .map((band) => (
            <li key={band.id} className="timeline-lod-admin-item">
              <label className="timeline-lod-admin-label">
                <input
                  type="checkbox"
                  checked={band.default_visible}
                  disabled={savingId === band.id}
                  onChange={() => void toggleVisible(band)}
                />
                <span className="timeline-lod-admin-name">{band.label}</span>
                <span className="timeline-lod-admin-meta">
                  {band.reveal_mode}
                  {band.id === 'tier_13_misc' ? ' · catch-all' : ''}
                </span>
              </label>
            </li>
          ))}
      </ul>
    </div>
  )
}
