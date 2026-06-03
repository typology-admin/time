import { useSyncExternalStore } from 'react'
import { getBuildVersion } from '../../data/supabase/bootstrap'

function subscribe() {
  return () => {}
}

export function VersionBadge() {
  const label = useSyncExternalStore(subscribe, getBuildVersion, () => 'dev')

  return (
    <footer className="timeline-version" aria-label={`Build ${label}`}>
      {label}
    </footer>
  )
}
