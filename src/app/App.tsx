import { useEffect, useState } from 'react'
import { getInitError, initSupabase } from '../data/supabase/bootstrap'
import { TimelineShell } from '../presentation/components/TimelineShell'

export default function App() {
  const [bootError, setBootError] = useState<string | null>(() => getInitError())

  useEffect(() => {
    void initSupabase()
      .then(() => {
        setBootError(getInitError())
      })
      .catch((err) => {
        setBootError(err instanceof Error ? err.message : 'Failed to initialize')
      })
  }, [])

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
