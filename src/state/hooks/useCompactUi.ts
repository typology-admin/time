import { useSyncExternalStore } from 'react'

const COMPACT_QUERY = '(max-width: 640px), (pointer: coarse)'

function subscribe(onStoreChange: () => void) {
  const mq = window.matchMedia(COMPACT_QUERY)
  mq.addEventListener('change', onStoreChange)
  return () => mq.removeEventListener('change', onStoreChange)
}

function getSnapshot() {
  return window.matchMedia(COMPACT_QUERY).matches
}

function getServerSnapshot() {
  return false
}

/** Phones and coarse-pointer devices (touch). */
export function useCompactUi(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
