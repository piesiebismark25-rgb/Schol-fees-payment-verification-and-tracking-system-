import { CalendarRange, KeyRound, LogIn, LogOut, PencilLine, ScrollText, Settings2, ShieldAlert, UserCog, type LucideIcon } from 'lucide-react'
import type { TagTone } from '../components/ui/Tag'

/** Plain-language descriptions of recorded actions. Unknown actions fall back to their code. */
const ACTIONS: Record<string, string> = {
  'auth.login': 'Signed in',
  'auth.logout': 'Signed out',
  'auth.login_failed': 'Failed sign-in',
  'auth.locked_out': 'Locked out after repeated failures',
  'auth.login_inactive': 'Sign-in refused (deactivated account)',
  'auth.password_changed': 'Changed own password',
  'auth.password_change_failed': 'Password change refused (wrong current password)',
  'auth.password_reset_requested': 'Asked for a password reset',
  'auth.password_reset': 'Reset password with a link',
  'user.created': 'Created an account',
  'user.updated': 'Edited an account',
  'user.activated': 'Reactivated an account',
  'user.deactivated': 'Deactivated an account',
  'user.reset_link_issued': 'Issued a password reset link',
  'user.reset_request_dismissed': 'Dismissed a reset request',
  'system.migrated': 'Updated the database structure',
  'system.admin_created': 'First administrator created',
  'settings.institution_updated': 'Changed institution details',
  'settings.security_updated': 'Changed sign-in security settings',
  'settings.logo_changed': 'Uploaded a new logo',
  'academic.current_period_set': 'Changed the current period',
  'audit.verified': 'Checked the audit trail',
}

export const GROUP_LABELS: Record<string, string> = {
  auth: 'Sign-in and passwords',
  user: 'User accounts',
  settings: 'Settings',
  academic: 'Academic calendar',
  department: 'Departments',
  programme: 'Programmes',
  level: 'Levels',
  academic_year: 'Academic years',
  semester: 'Semesters',
  system: 'System',
  audit: 'Audit checks',
}

export const describeAction = (action: string) => {
  if (ACTIONS[action]) return ACTIONS[action]
  const [entity, verb] = action.split('.')
  if (verb === 'created' || verb === 'updated') {
    const noun = entity.replace(/_/g, ' ')
    return `${verb === 'created' ? 'Added' : 'Edited'} ${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`
  }
  return action
}

export const isFailureAction = (action: string) => /failed|locked_out|inactive/.test(action)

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

