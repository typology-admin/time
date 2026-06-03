import { useEffect, useState } from 'react'
import { getInitError, initSupabase } from '../data/supabase/bootstrap'
import { TimelineShell } from '../presentation/components/TimelineShell'

export default function App() {
  const [ready, setReady] = useState(false)
  const [bootError, setBootError] = useState<string | null>(null)

  useEffect(() => {
    void initSupabase()
      .then(() => {
        setBootError(getInitError())
        setReady(true)
      })
      .catch((err) => {
        setBootError(err instanceof Error ? err.message : 'Failed to initialize')
        setReady(true)
      })
  }, [])

  if (!ready) {
    return (
      <div className="timeline-shell">
        <header className="timeline-chrome">
          <h1 className="timeline-title">time</h1>
          <p className="timeline-meta">loading…</p>
        </header>
      </div>
    )
  }

  if (bootError) {
    return (
      <div className="timeline-shell">
        <header className="timeline-chrome">
          <h1 className="timeline-title">time</h1>
          <p className="timeline-meta">{bootError}</p>
        </header>
      </div>
    )
  }

  return <TimelineShell />
}
