import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { ActivityChart, type ActivityDay } from '../components/charts/ActivityChart'
import { Alert } from '../components/ui/Alert'
import { cx } from '../lib/cx'
import { formatDateTime, greeting } from '../lib/format'
import { useApi } from '../lib/useApi'
import { describeAction, isFailureAction } from './admin/AuditTrail'

interface Overview {
  period: { year: string; semester: string; starts_on: string; ends_on: string; progress: number; days_left: number } | null
  academic?: { programmes: number; departments: number; levels: number }
  staff?: { active: number; never_signed_in: number; pending_reset_requests: number | null }
  activity?: ActivityDay[]
  recent?: Array<{ id: number; occurred_at: string; actor: string; action: string }>
  integrity?: { checked_at: string; intact: boolean } | null
  failed_sign_ins_7d?: number
}

const longDate = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })

/**
 * Accounts Office dashboard, set like a report: plain heading, one ruled summary strip,
 * the activity chart and a dated log. Every figure comes from /dashboard/overview.
 */
export function Dashboard() {
  const { user, can } = useAuth()
  const { data, error, loading } = useApi<Overview>('/dashboard/overview')
  if (!user) return null

  const name = user.full_name.replace(/^(DEMO|Mr|Mrs|Ms|Dr|Prof)\.?\s+/i, '').split(' ')[0]

  const figures: Array<{ label: string; value: number; note: string; to: string; attention?: boolean }> = []
  if (data?.staff) {
    figures.push({
      label: 'Staff accounts',
      value: data.staff.active,
      note: data.staff.never_signed_in > 0 ? `${data.staff.never_signed_in} yet to sign in` : 'all have signed in',
      to: '/admin/users',
    })
  }
  if (data?.academic) {
    figures.push({
      label: 'Programmes',
      value: data.academic.programmes,
      note: `${data.academic.departments} departments, ${data.academic.levels} levels`,
      to: '/admin/academic',
    })
  }
  if (data?.failed_sign_ins_7d !== undefined) {
    figures.push({
      label: 'Failed sign-ins',
      value: data.failed_sign_ins_7d,
      note: 'last 7 days',
      to: '/admin/audit',
      attention: data.failed_sign_ins_7d > 10,
    })
  }
  if (data?.staff && data.staff.pending_reset_requests !== null) {
    figures.push({
      label: 'Reset requests',
      value: data.staff.pending_reset_requests,
      note: data.staff.pending_reset_requests === 0 ? 'none waiting' : 'waiting for a link',
      to: '/admin/users',
      attention: data.staff.pending_reset_requests > 0,
    })
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Heading */}
      <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            {greeting()}, {name}
          </h1>
          <p className="mt-1.5 text-md text-ink-2">Accounts Office overview</p>
        </div>
        <Period period={data?.period ?? null} loading={loading} canSet={can('academic.manage')} />
      </header>

      {error && <Alert tone="danger">{error}</Alert>}

      {/* Summary strip */}
      {figures.length > 0 && (
        <section aria-label="Summary" className="grid overflow-hidden rounded-lg border border-line bg-surface sm:grid-cols-2 xl:grid-cols-4">
          {figures.map((f, i) => (
            <Link
              key={f.label}
              to={f.to}
              className={cx(
                'group px-6 py-5 transition-colors hover:bg-paper',
                i > 0 && 'border-t border-line sm:border-t-0',
                i % 2 === 1 && 'sm:border-l',
                i >= 2 && 'sm:border-t xl:border-t-0',
                i > 0 && 'xl:border-l',
              )}
            >
              <p className="text-sm text-ink-2">{f.label}</p>
              <p className={cx('figure mt-2 text-[2.5rem] leading-none font-bold', f.attention ? 'text-warn' : 'text-ink')}>{f.value.toLocaleString()}</p>
              <p className="mt-2 text-sm text-ink-3 group-hover:text-accent">{f.note}</p>
            </Link>
          ))}
        </section>
      )}
      {loading && !data && <div className="h-32 animate-pulse rounded-lg border border-line bg-surface" />}

      {/* Activity + log */}
      {data?.activity && data.recent && (
        <div className="grid gap-8 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Panel title="System activity" note="Sign-ins and recorded changes per day, last 14 days" link={{ to: '/admin/audit', label: 'Audit trail' }}>
            <ActivityChart days={data.activity} />
          </Panel>

          <Panel title="Latest entries" link={{ to: '/admin/audit', label: 'View all' }}>
            {data.recent.length === 0 ? (
              <p className="py-6 text-sm text-ink-3">Nothing recorded yet.</p>
            ) : (
              <ol className="divide-y divide-line">
                {data.recent.map((e) => (
                  <li key={e.id} className="grid grid-cols-[1fr_auto] gap-x-4 py-3">
                    <div className="min-w-0">
                      <p className={cx('truncate text-base', isFailureAction(e.action) ? 'text-danger' : 'text-ink')}>{describeAction(e.action)}</p>
                      <p className="truncate text-sm text-ink-3">{e.actor}</p>
                    </div>
                    <p className="pt-0.5 text-right text-sm text-ink-3 tabular">{clock(e.occurred_at)}</p>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>
      )}

      {/* Records */}
      <section className="grid gap-x-8 gap-y-6 border-t border-line pt-6 md:grid-cols-2">
        <Note title="Fee collections">
          Assessed, verified and outstanding fees will be reported here once billing and payment recording start. Figures will
          come from verified payments only.
        </Note>
        {data?.integrity !== undefined && (
          <Note title="Audit trail">
            {data.integrity === null ? (
              <>
                Not checked yet.{' '}
                <Link to="/admin/audit" className="text-accent hover:underline">
                  Run a check
                </Link>
              </>
            ) : data.integrity.intact ? (
              <>
                <span className="font-medium text-accent">Intact</span> — every entry matched its seal when last checked on{' '}
                {formatDateTime(data.integrity.checked_at)}.
              </>
            ) : (
              <>
                <span className="font-medium text-danger">Altered</span> — an entry no longer matches its seal.{' '}
                <Link to="/admin/audit" className="text-accent hover:underline">
                  Review now
                </Link>
              </>
            )}
          </Note>
        )}
      </section>
    </div>
  )
}

function Period({ period, loading, canSet }: { period: Overview['period']; loading: boolean; canSet: boolean }) {
  if (loading && !period) return <div className="h-12 w-72 animate-pulse rounded-md bg-surface-2" />
  if (!period) {
    return (
      <p className="text-base text-ink-2">
        No current academic period.{' '}
        {canSet && (
          <Link to="/admin/academic" className="text-accent hover:underline">
            Set it in Academic setup
          </Link>
        )}
      </p>
    )
  }
  const pct = Math.round(period.progress * 100)
  return (
    <div className="w-full lg:w-80">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-medium text-ink">
          {period.semester}, {period.year}
        </p>
        <p className="text-sm text-ink-3">{period.days_left === 0 ? 'ended' : `${period.days_left} days left`}</p>
      </div>
      <div className="mt-2 h-1 bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Semester progress">
        <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-ink-3">
        {longDate(period.starts_on)} – {longDate(period.ends_on)}
      </p>
    </div>
  )
}

function Panel({ title, note, link, children }: { title: string; note?: string; link?: { to: string; label: string }; children: ReactNode }) {
  return (
    <section>
      <header className="mb-3 flex items-baseline justify-between gap-4 border-b border-line pb-3">
        <div>
          <h2 className="font-display text-md font-bold text-ink">{title}</h2>
          {note && <p className="mt-0.5 text-sm text-ink-3">{note}</p>}
        </div>
        {link && (
          <Link to={link.to} className="shrink-0 text-sm text-accent hover:underline">
            {link.label}
          </Link>
        )}
      </header>
      {children}
    </section>
  )
}

function Note({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-sm font-medium text-ink">{title}</h2>
      <p className="mt-1 text-base text-ink-2">{children}</p>
    </div>
  )
}

/** "14:05" today, "27 Nov" otherwise (Accra time). */
function clock(utc: string): string {
  const d = new Date(utc.replace(' ', 'T') + 'Z')
  const today = new Date().toLocaleDateString('en-GB', { timeZone: 'Africa/Accra' })
  const day = d.toLocaleDateString('en-GB', { timeZone: 'Africa/Accra' })
  return day === today
    ? d.toLocaleTimeString('en-GB', { timeZone: 'Africa/Accra', hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('en-GB', { timeZone: 'Africa/Accra', day: 'numeric', month: 'short' })
}
