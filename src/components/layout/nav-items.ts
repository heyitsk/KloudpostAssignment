import { LayoutDashboardIcon, ListIcon, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboardIcon },
  { to: '/entries', label: 'Crowd Entries', icon: ListIcon },
]
