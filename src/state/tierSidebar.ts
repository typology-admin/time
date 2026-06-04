export const TIER_LABEL_WIDTH_EXPANDED = 172
export const TIER_LABEL_WIDTH_COLLAPSED = 40

const STORAGE_KEY = 'time-tier-sidebar-collapsed'

export function readTierSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function writeTierSidebarCollapsed(collapsed: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0')
  } catch {
    /* ignore */
  }
}

export function tierLabelWidth(collapsed: boolean): number {
  return collapsed ? TIER_LABEL_WIDTH_COLLAPSED : TIER_LABEL_WIDTH_EXPANDED
}
