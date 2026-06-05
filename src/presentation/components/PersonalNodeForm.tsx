import { useState, type FormEvent } from 'react'
import type { LodTier } from '../../data/types/timeline'
import { createPersonalNode } from '../../data/queries/personalNodes'

const LOD_OPTIONS: { value: LodTier; label: string }[] = [
  { value: 'tier_5_human', label: 'People' },
  { value: 'tier_4_cultural', label: 'Culture' },
  { value: 'tier_3_era', label: 'Era' },
  { value: 'tier_6_science', label: 'Science' },
]

export interface PersonalNodeFormProps {
  ownerId: string
  onCreated?: () => void
}

export function PersonalNodeForm({ ownerId, onCreated }: PersonalNodeFormProps) {
  const [title, setTitle] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [lodTier, setLodTier] = useState<LodTier>('tier_5_human')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const timeStart = Number(start)
    const timeEnd = Number(end)
    if (!title.trim() || !Number.isFinite(timeStart) || !Number.isFinite(timeEnd)) return
    setBusy(true)
    setMessage(null)
    try {
      await createPersonalNode({
        ownerId,
        title: title.trim(),
        timeStart,
        timeEnd: Math.max(timeEnd, timeStart),
        lodTier,
      })
      setTitle('')
      setStart('')
      setEnd('')
      setMessage('Personal segment saved to your account.')
      onCreated?.()
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not save')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="timeline-personal-node-form" onSubmit={(e) => void handleSubmit(e)}>
      <p className="timeline-suggest-intro">Your personal time segment (visible when signed in)</p>
      <label className="timeline-auth-label">
        Title
        <input
          className="timeline-auth-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </label>
      <div className="timeline-personal-node-years">
        <label className="timeline-auth-label">
          Start year
          <input
            className="timeline-auth-input"
            type="number"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            required
          />
        </label>
        <label className="timeline-auth-label">
          End year
          <input
            className="timeline-auth-input"
            type="number"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            required
          />
        </label>
      </div>
      <label className="timeline-auth-label">
        LOD row
        <select
          className="timeline-auth-input"
          value={lodTier}
          onChange={(e) => setLodTier(e.target.value as LodTier)}
        >
          {LOD_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      {message ? <p className="timeline-suggest-message">{message}</p> : null}
      <button type="submit" className="timeline-btn" disabled={busy}>
        {busy ? 'Saving…' : 'Save personal segment'}
      </button>
    </form>
  )
}
