import { useEffect, useState } from 'react'
import {
  fetchPendingSuggestions,
  reviewSuggestion,
  type PendingSuggestion,
} from '../../data/queries/segmentSuggestions'

export function EditorReviewPanel() {
  const [items, setItems] = useState<PendingSuggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const data = await fetchPendingSuggestions()
        if (!cancelled) setItems(data)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [])

  const handleReview = async (id: string, status: 'approved' | 'rejected') => {
    await reviewSuggestion(id, status)
    setItems((prev) => prev.filter((item) => item.id !== id))
  }

  if (loading) return <p className="timeline-editor-review-muted">Loading suggestions…</p>
  if (error) return <p className="timeline-auth-error">{error}</p>
  if (items.length === 0) {
    return <p className="timeline-editor-review-muted">No pending suggestions.</p>
  }

  return (
    <ul className="timeline-editor-review-list">
      {items.map((item) => (
        <li key={item.id} className="timeline-editor-review-item">
          <div className="timeline-editor-review-head">
            <strong>{item.title}</strong>
            <span className="timeline-editor-review-kind">{item.kind}</span>
          </div>
          {typeof item.payload?.note === 'string' ? (
            <p className="timeline-editor-review-note">{item.payload.note}</p>
          ) : null}
          <div className="timeline-editor-review-actions">
            <button
              type="button"
              className="timeline-btn timeline-btn-small"
              onClick={() => void handleReview(item.id, 'approved')}
            >
              Approve
            </button>
            <button
              type="button"
              className="timeline-btn timeline-btn-secondary timeline-btn-small"
              onClick={() => void handleReview(item.id, 'rejected')}
            >
              Reject
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}
