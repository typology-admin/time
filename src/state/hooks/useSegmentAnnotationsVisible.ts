import { useCallback, useState } from 'react'

const STORAGE_KEY = 'time-segment-annotations-visible'

function readVisible(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== '0'
  } catch {
    return true
  }
}

export function useSegmentAnnotationsVisible() {
  const [annotationsVisible, setAnnotationsVisible] = useState(readVisible)

  const toggleAnnotationsVisible = useCallback(() => {
    setAnnotationsVisible((prev) => {
      const next = !prev
      try {
        localStorage.setItem(STORAGE_KEY, next ? '1' : '0')
      } catch {
        /* ignore */
      }
      return next
    })
  }, [])

  return { annotationsVisible, toggleAnnotationsVisible }
}
