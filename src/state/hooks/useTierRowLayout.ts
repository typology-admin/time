import { useCallback, useState } from 'react'
import {
  readTierRowLayoutMode,
  writeTierRowLayoutMode,
  type TierRowLayoutMode,
} from '../tierRowLayout'

export function useTierRowLayout() {
  const [rowLayoutMode, setRowLayoutMode] = useState<TierRowLayoutMode>(() => readTierRowLayoutMode())

  const setRowLayout = useCallback((mode: TierRowLayoutMode) => {
    setRowLayoutMode(mode)
    writeTierRowLayoutMode(mode)
  }, [])

  return { rowLayoutMode, setRowLayout }
}

export type { TierRowLayoutMode }
