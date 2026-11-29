import type { ActivityDay } from '../components/charts/ActivityChart'
import type { Institution } from '../auth/types'

/** Shape of GET /dashboard/overview (blocks appear only when the role may see them). */
export interface Overview {
  period: { year: string; semester: string; starts_on: string; ends_on: string; progress: number; days_left: number } | null
  academic?: { programmes: number; departments: number; levels: number }
  staff?: { active: number; never_signed_in: number; pending_reset_requests: number | null }
  activity?: ActivityDay[]
  recent?: Array<{ id: number; occurred_at: string; actor: string; action: string }>
  integrity?: { checked_at: string; intact: boolean } | null
  failed_sign_ins_7d?: number
}

export interface SetupStep {
  label: string
  done: boolean
  to: string
}

/** The go-live checklist, worked out from real data. Only steps the role can act on or see are listed. */
export function setupSteps(data: Overview | null, institution: Institution, can: (...p: string[]) => boolean): SetupStep[] {
  if (!data) return []
  const steps: Array<SetupStep & { show: boolean }> = [
    { label: 'Add the Accounts Office phone and email', done: !!(institution.phone && institution.email), to: '/admin/settings', show: can('settings.view') },
    { label: 'Set the current academic year and semester', done: !!data.period, to: '/admin/academic', show: can('academic.view') },
    { label: 'Add the programmes the college runs', done: (data.academic?.programmes ?? 0) > 0, to: '/admin/academic', show: !!data.academic },
    { label: 'Give the Accounts Office team their accounts', done: (data.staff?.active ?? 0) > 1, to: '/admin/users', show: !!data.staff },
    { label: 'Check the audit trail once', done: !!data.integrity, to: '/admin/audit', show: data.integrity !== undefined },
  ]
  return steps.filter((s) => s.show).map(({ show: _show, ...s }) => s)
}

export interface AttentionItem {
  id: string
  tone: 'warning' | 'danger' | 'info'
  title: string
  detail: string
  to: string
}

/**
 * What needs attention now, most urgent first. Used by the top-bar bell and the dashboard.
 * Until in-app notifications arrive (Phase 10), these are derived from live data.
 */
export function attentionItems(data: Overview | null, institution: Institution, can: (...p: string[]) => boolean): AttentionItem[] {
  if (!data) return []
  const items: AttentionItem[] = []
  if (data.integrity && !data.integrity.intact) {
    items.push({ id: 'integrity', tone: 'danger', title: 'Audit trail has been altered', detail: 'An entry no longer matches its seal. Review it now.', to: '/admin/audit' })
  }
  if (can('academic.view')) {
    if (!data.period) {
      items.push({ id: 'period', tone: 'warning', title: 'No current semester', detail: 'Mark the running semester as current before billing.', to: '/admin/academic' })
    } else if (data.period.days_left === 0) {
      items.push({ id: 'period', tone: 'warning', title: `${data.period.semester} ${data.period.year} has ended`, detail: 'Mark the next semester as current.', to: '/admin/academic' })
    }
  }
  const resets = data.staff?.pending_reset_requests ?? 0
  if (resets > 0) {
    items.push({ id: 'resets', tone: 'warning', title: `${resets} password reset request${resets === 1 ? '' : 's'} waiting`, detail: 'Confirm who is asking, then issue a link.', to: '/admin/users' })
  }
  if ((data.failed_sign_ins_7d ?? 0) > 10) {
    items.push({ id: 'failed', tone: 'danger', title: `${data.failed_sign_ins_7d} failed sign-ins this week`, detail: 'Check the audit trail for repeated attempts.', to: '/admin/audit' })
  }
  const steps = setupSteps(data, institution, can)
  const todo = steps.filter((s) => !s.done)
  if (todo.length > 0) {
    items.push({ id: 'setup', tone: 'info', title: `Setup: ${todo.length} step${todo.length === 1 ? '' : 's'} left`, detail: todo[0].label, to: todo[0].to })
  }
  return items
}
