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
