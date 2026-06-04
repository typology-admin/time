import { useSyncExternalStore } from 'react'
import { getBuildVersion } from '../../data/supabase/bootstrap'

function subscribe() {
  return () => {}
}

export interface VersionBadgeProps {
  /** When true, renders inline in the header instead of a fixed footer chip. */
  inline?: boolean
}

export function VersionBadge({ inline = false }: VersionBadgeProps) {
  const label = useSyncExternalStore(subscribe, getBuildVersion, () => 'dev')

  return (
    <span
      className={inline ? 'timeline-version timeline-version--inline' : 'timeline-version'}
      aria-label={`Build ${label}`}
    >
      {label}
    </span>
  )
}
