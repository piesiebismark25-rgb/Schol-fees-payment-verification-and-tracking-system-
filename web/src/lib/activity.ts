import { CalendarRange, KeyRound, LogIn, LogOut, PencilLine, ScrollText, Settings2, ShieldAlert, UserCog, type LucideIcon } from 'lucide-react'
import type { TagTone } from '../components/ui/Tag'
import { isFailureAction } from '../pages/admin/AuditTrail'

/** Kind of entry → icon, colour and category label. */
export function kindOf(action: string): {
  icon: LucideIcon
  tone: TagTone
  label: string
} {
  if (action === 'auth.login') return { icon: LogIn, tone: 'blue', label: 'Sign-in' }
  if (action === 'auth.logout') return { icon: LogOut, tone: 'neutral', label: 'Sign-out' }
  if (isFailureAction(action)) return { icon: ShieldAlert, tone: 'red', label: 'Security' }
  if (action.startsWith('auth.password')) return { icon: KeyRound, tone: 'amber', label: 'Password' }
  if (action.startsWith('user.')) return { icon: UserCog, tone: 'amber', label: 'Account' }
  if (action.startsWith('settings.')) return { icon: Settings2, tone: 'neutral', label: 'Settings' }
  if (/^(academic|department|programme|level|semester|academic_year)\./.test(action)) return { icon: CalendarRange, tone: 'orange', label: 'Academic' }
  if (action.startsWith('audit.') || action.startsWith('system.')) return { icon: ScrollText, tone: 'neutral', label: 'System' }
  return { icon: PencilLine, tone: 'orange', label: 'Change' }
}

