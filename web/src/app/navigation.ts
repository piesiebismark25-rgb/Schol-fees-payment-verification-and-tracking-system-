import { CalendarRange, KeyRound, LayoutGrid, ScrollText, Settings, ShieldCheck, Users, type LucideIcon } from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  /** The user needs every one of these. Empty = any signed-in user. */
  permissions: string[]
}

export interface NavSection {
  title: string | null
  items: NavItem[]
}

/**
 * Only modules that actually work are listed. Each phase adds its section here
 * (Students, Billing, Payments, Reconciliation, Reports…).
 */
export const navigation: NavSection[] = [
  {
    title: null,
    items: [{ label: 'Dashboard', to: '/', icon: LayoutGrid, permissions: [] }],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Academic setup', to: '/admin/academic', icon: CalendarRange, permissions: ['academic.view'] },
      { label: 'Staff accounts', to: '/admin/users', icon: Users, permissions: ['users.view'] },
      { label: 'Roles', to: '/admin/roles', icon: ShieldCheck, permissions: ['roles.view'] },
      { label: 'Settings', to: '/admin/settings', icon: Settings, permissions: ['settings.view'] },
      { label: 'Audit trail', to: '/admin/audit', icon: ScrollText, permissions: ['audit.view'] },
    ],
  },
  {
    title: 'Your account',
    items: [{ label: 'Password', to: '/account/password', icon: KeyRound, permissions: [] }],
  },
]
