import { ChevronRight, ShieldCheck } from 'lucide-react'
import { Fragment, useEffect, useMemo, useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { PageHeader } from '../../components/ui/PageHeader'
import { Select } from '../../components/ui/Select'
import { EmptyState, Pagination, type PageMeta } from '../../components/ui/Table'
import { api } from '../../lib/api'
import { cx } from '../../lib/cx'
import { formatDateTime } from '../../lib/format'
import { useApi } from '../../lib/useApi'

interface Entry {
  id: number
  occurred_at: string
  actor: { id: number | null; name: string; role: string }
  action: string
  entity: { type: string; id: string } | null
  ip_address: string | null
  details: Record<string, unknown> | null
}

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

const GROUP_LABELS: Record<string, string> = {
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

export function AuditTrail() {
  const [group, setGroup] = useState('')
  const [actor, setActor] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [debouncedActor, setDebouncedActor] = useState('')
  const [open, setOpen] = useState<number | null>(null)
  const [check, setCheck] = useState<{ intact: boolean; entries_checked: number; first_broken_id: number | null } | null>(null)
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedActor(actor.trim()), 250)
    return () => window.clearTimeout(t)
  }, [actor])
  useEffect(() => setPage(1), [group, debouncedActor, from, to])

  const query = useMemo(() => {
    const p = new URLSearchParams({ page: String(page) })
    if (group) p.set('action', group)
    if (debouncedActor) p.set('actor', debouncedActor)
    if (from) p.set('from', from)
    if (to) p.set('to', to)
    return `/audit-logs?${p}`
  }, [group, debouncedActor, from, to, page])

  const { data, error, loading, reload } = useApi<{ entries: Entry[]; meta: PageMeta; action_groups: string[] }>(query)

  const verify = async () => {
    setChecking(true)
    try {
      setCheck(await api.post('/audit-logs/verify'))
      void reload()
    } finally {
      setChecking(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Audit trail"
        description="Every sign-in, change and approval, in order. Entries cannot be edited or removed; each one is sealed to the one before it."
        actions={
          <Button icon={<ShieldCheck className="size-4" strokeWidth={1.5} />} loading={checking} onClick={verify}>
            Check integrity
          </Button>
        }
      />

      {check && (
        <Alert tone={check.intact ? 'success' : 'danger'} className="mt-6" title={check.intact ? 'Audit trail intact' : 'Audit trail has been altered'}>
          {check.intact
            ? `All ${check.entries_checked.toLocaleString()} entries match their seals.`
            : `Entry #${check.first_broken_id} (or one before it) was changed or removed outside the system. Report this to the Head of Accounts and the auditor.`}
        </Alert>
      )}

      <div className="mt-6 grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
        <Select compact aria-label="Activity" value={group} onChange={(e) => setGroup(e.target.value)} placeholder="All activity" options={(data?.action_groups ?? []).map((g) => ({ value: g, label: GROUP_LABELS[g] ?? g }))} />
        <input
          type="search"
          aria-label="Person"
          placeholder="Person's name"
          value={actor}
          onChange={(e) => setActor(e.target.value)}
          className="h-9 rounded-md border border-line-strong bg-surface px-3 text-base placeholder:text-ink-3 focus:outline-2 focus:outline-offset-2 focus:outline-accent"
        />
        <input type="date" aria-label="From date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 rounded-md border border-line-strong bg-surface px-3 text-base text-ink-2" />
        <input type="date" aria-label="To date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 rounded-md border border-line-strong bg-surface px-3 text-base text-ink-2" />
      </div>

      {error && <Alert tone="danger" className="mt-4">{error}</Alert>}

      <div className="relative mt-4 overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full border-collapse text-base">
          <caption className="sr-only">Audit entries, newest first</caption>
          <thead>
            <tr className="border-b border-line bg-surface-2/60 text-left text-sm text-ink-2">
              <th scope="col" className="h-9 w-8 px-3"><span className="sr-only">Details</span></th>
              <th scope="col" className="h-9 px-3 font-medium whitespace-nowrap">When</th>
              <th scope="col" className="h-9 px-3 font-medium">Who</th>
              <th scope="col" className="h-9 px-3 font-medium">What</th>
              <th scope="col" className="hidden h-9 px-3 text-right font-medium md:table-cell">Entry</th>
            </tr>
          </thead>
          <tbody>
            {data?.entries.map((e) => (
              <Fragment key={e.id}>
                <tr className={cx('border-b border-line', open === e.id ? 'bg-paper' : 'hover:bg-surface-2/60')}>
                  <td className="px-3">
                    {e.details && (
                      <button type="button" onClick={() => setOpen(open === e.id ? null : e.id)} aria-expanded={open === e.id} aria-label="Show details" className="flex size-6 items-center justify-center rounded-sm text-ink-3 hover:bg-surface-2 hover:text-ink">
                        <ChevronRight className={cx('size-4 transition-transform', open === e.id && 'rotate-90')} strokeWidth={1.5} />
                      </button>
                    )}
                  </td>
                  <td className="h-11 px-3 text-sm whitespace-nowrap text-ink-2 tabular">{formatDateTime(e.occurred_at)}</td>
                  <td className="px-3">
                    <span className="text-ink">{e.actor.name}</span>
                    <span className="block text-xs text-ink-3">{e.actor.role.replace(/_/g, ' ')}</span>
                  </td>
                  <td className={cx('px-3', isFailureAction(e.action) ? 'text-danger' : 'text-ink')}>{describeAction(e.action)}</td>
                  <td className="hidden px-3 text-right text-sm text-ink-3 tabular md:table-cell">#{e.id}</td>
                </tr>
                {open === e.id && e.details && (
                  <tr className="border-b border-line bg-paper">
                    <td />
                    <td colSpan={4} className="px-3 pb-3">
                      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[10rem_1fr]">
                        {Object.entries(e.details).map(([k, v]) => (
                          <Fragment key={k}>
                            <dt className="text-ink-3">{k.replace(/_/g, ' ')}</dt>
                            <dd className="min-w-0 break-words text-ink-2">{formatDetail(v)}</dd>
                          </Fragment>
                        ))}
                        {e.ip_address && (
                          <>
                            <dt className="text-ink-3">IP address</dt>
                            <dd className="text-ink-2 tabular">{e.ip_address}</dd>
                          </>
                        )}
                      </dl>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {!loading && data?.entries.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-10">
                  <EmptyState title="No entries match these filters">Widen the date range or clear the filters.</EmptyState>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {data && <Pagination meta={data.meta} onPage={setPage} />}
    </>
  )
}

function formatDetail(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'object' && v !== null && 'from' in v && 'to' in v) {
    const c = v as { from: unknown; to: unknown }
    return `${formatDetail(c.from)} → ${formatDetail(c.to)}`
  }
  if (Array.isArray(v)) return v.map(formatDetail).join(', ')
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}
