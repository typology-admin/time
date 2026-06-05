import { useState, type FormEvent } from 'react'
import type { TimelineNode } from '../../data/types/timeline'
import { submitSegmentSuggestion } from '../../data/queries/segmentSuggestions'
import type { UserProfile } from '../../state/hooks/useAuth'

export interface SegmentSuggestPanelProps {
  profile: UserProfile
  selectedNode: TimelineNode | null
  onSubmitted?: () => void
}

export function SegmentSuggestPanel({
  profile,
  selectedNode,
  onSubmitted,
}: SegmentSuggestPanelProps) {
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    setBusy(true)
    setMessage(null)
    try {
      await submitSegmentSuggestion({
        kind: selectedNode ? 'detail' : 'segment',
        title: title.trim(),
        payload: {
          note: note.trim() || undefined,
          anchorNodeId: selectedNode?.id,
          anchorTitle: selectedNode?.title,
          suggestedBy: profile.id,
        },
      })
      setTitle('')
      setNote('')
      setMessage('Suggestion sent to editors.')
      onSubmitted?.()
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not submit')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="timeline-suggest-form" onSubmit={(e) => void handleSubmit(e)}>
      <p className="timeline-suggest-intro">
        {selectedNode
          ? `Suggest a detail for “${selectedNode.title}”`
          : 'Suggest a new time segment'}
      </p>
      <label className="timeline-auth-label">
        Title
        <input
          className="timeline-auth-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Piano Concerto No. 21"
          required
        />
      </label>
      <label className="timeline-auth-label">
        Notes (optional)
        <textarea
          className="timeline-auth-input timeline-suggest-notes"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          placeholder="Years, sources, or why this belongs on the timeline"
        />
      </label>
      {message ? <p className="timeline-suggest-message">{message}</p> : null}
      <button type="submit" className="timeline-btn" disabled={busy}>
        {busy ? 'Sending…' : 'Submit suggestion'}
      </button>
    </form>
  )
}
