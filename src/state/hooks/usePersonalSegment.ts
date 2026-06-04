import { useCallback, useState } from 'react'
import type { PersonalSegment } from '../../data/types/personalSegment'
import { readPersonalSegment, writePersonalSegment } from '../personalSegment'

export function usePersonalSegment() {
  const [personalSegment, setPersonalSegment] = useState<PersonalSegment | null>(
    readPersonalSegment,
  )

  const applyPersonalSegment = useCallback((segment: PersonalSegment) => {
    writePersonalSegment(segment)
    setPersonalSegment(segment)
  }, [])

  const clearPersonalSegment = useCallback(() => {
    writePersonalSegment(null)
    setPersonalSegment(null)
  }, [])

  return { personalSegment, applyPersonalSegment, clearPersonalSegment }
}
