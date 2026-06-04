import { useCallback, useState } from 'react'
import { readTierSidebarCollapsed, writeTierSidebarCollapsed } from '../tierSidebar'

export function useTierSidebar() {
  const [collapsed, setCollapsed] = useState(readTierSidebarCollapsed)

  const toggleSidebar = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev
      writeTierSidebarCollapsed(next)
      return next
    })
  }, [])

  return { sidebarCollapsed: collapsed, toggleSidebar }
}
