import { KeyRound, LayoutGrid, type LucideIcon } from 'lucide-react'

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
 * (Students, Billing, Payments, Reconciliation, Reports, Administration…).
 */
export const navigation: NavSection[] = [
  {
    title: null,
    items: [{ label: 'Overview', to: '/', icon: LayoutGrid, permissions: [] }],
  },
  {
    title: 'Your account',
    items: [{ label: 'Password', to: '/account/password', icon: KeyRound, permissions: [] }],
  },
]
