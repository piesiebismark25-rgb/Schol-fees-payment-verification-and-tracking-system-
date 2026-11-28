import { ArrowUpRight, CalendarClock, CircleAlert, KeyRound, ShieldAlert, ShieldCheck, UserCheck, UserRoundX, WalletCards, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { ActivityCalendar } from '../components/charts/ActivityCalendar'
import { Alert } from '../components/ui/Alert'
import { cx } from '../lib/cx'
import { setupSteps, type Overview } from '../lib/dashboard'
import { formatDateTime, greeting } from '../lib/format'
import { useApi } from '../lib/useApi'
import { describeAction, isFailureAction } from './admin/AuditTrail'

const TZ = 'Africa/Accra'
const utc = (s: string) => new Date(s.replace(' ', 'T') + 'Z')
const shortDate = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' })

/**
 * Dashboard in rounded white cards: semester (with progress bars and an in-card alert),
 * the Accounts Office team, 12 weeks of activity, the day book table and fee collections.
 * Every figure comes from /dashboard/overview.
 */
export function Dashboard() {
  const { user, institution, can } = useAuth()
  const { data, error, loading } = useApi<Overview>('/dashboard/overview')
  if (!user) return null

  const name = user.full_name.replace(/^(DEMO|Mr|Mrs|Ms|Dr|Prof)\.?\s+/i, '').split(' ')[0]
  const steps = setupSteps(data, institution, can)
  const stepsDone = steps.filter((s) => s.done).length

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-[1.75rem] leading-tight font-bold text-ink sm:text-[2rem]">Dashboard</h1>
        <p className="mt-1 text-md text-ink-2">
          {greeting()}, {name}. Here is the Accounts Office at a glance.
        </p>
      </header>

      {error && <Alert tone="danger">{error}</Alert>}

      {loading && !data && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-xl bg-surface shadow-card" />
          <div className="h-72 animate-pulse rounded-xl bg-surface shadow-card" />
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <SemesterCard data={data} steps={{ done: stepsDone, total: steps.length }} canSet={can('academic.manage')} />
            {data.staff ? <TeamCard data={data} /> : <CollectionsCard />}
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
            {data.activity && (
              <Card>
                <CardHead title="Activity" tag="Last 12 weeks" subtitle="Every sign-in and recorded change, one square per day" />
                <div className="mt-5">
                  <ActivityCalendar days={data.activity} />
                </div>
              </Card>
            )}
            {data.staff && <CollectionsCard />}
          </div>

          {data.recent && <DayBook data={data} />}
        </>
      )}
    </div>
  )
}

/* ── Building blocks ─────────────────────────────────────────────────── */

function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx('rounded-xl border border-line/70 bg-surface p-5 shadow-card sm:p-6', className)}>{children}</section>
}

function CardHead({ title, tag, subtitle, aside }: { title: string; tag?: ReactNode; subtitle?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-md font-bold text-ink">{title}</h2>
          {tag && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">{tag}</span>}
        </div>
        {subtitle && <p className="mt-1 text-sm text-ink-3">{subtitle}</p>}
      </div>
      {aside}
    </div>
  )
}

function CardFoot({ to, children }: { to: string; children: ReactNode }) {
  return (
    <div className="mt-5 flex justify-end border-t border-line pt-4">
      <Link to={to} className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline">
        {children}
        <ArrowUpRight className="size-4" strokeWidth={2} aria-hidden />
      </Link>
    </div>
  )
}

function Meter({ label, detail, value }: { label: string; detail: string; value: number }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <p className="text-ink-2">
          <span className="font-medium text-ink">{label}</span> · {detail}
        </p>
        <p className="font-medium text-ink tabular">{pct}%</p>
      </div>
      <div className="mt-2 h-2 rounded-full bg-surface-2" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/* ── Semester ─────────────────────────────────────────────────────────── */

function SemesterCard({ data, steps, canSet }: { data: Overview; steps: { done: number; total: number }; canSet: boolean }) {
  const p = data.period
  return (
    <Card>
      <CardHead
        title={p ? p.semester : 'Current semester'}
        tag={p ? (p.days_left === 0 ? 'Ended' : p.year) : 'Not set'}
        subtitle={p ? `${shortDate(p.starts_on)} – ${shortDate(p.ends_on)}` : 'No academic period is marked as current'}
        aside={
          p && p.days_left > 0 ? (
            <p className="shrink-0 text-right">
              <span className="figure text-[2.5rem] leading-none font-bold text-ink">{p.days_left}</span>
              <span className="ml-1 text-md text-ink-3">/days left</span>
            </p>
          ) : undefined
        }
      />

      <div className="mt-6 flex flex-col gap-5">
        {p && <Meter label="Semester" detail={p.days_left === 0 ? 'completed' : 'time elapsed'} value={p.progress} />}
        {steps.total > 0 && <Meter label="System setup" detail={`${steps.done} of ${steps.total} steps done`} value={steps.done / steps.total} />}
      </div>

      {(!p || p.days_left === 0) && (
        <div className="mt-5 flex flex-col gap-3 rounded-lg border border-danger/20 bg-danger-soft px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2.5">
            <CircleAlert className="mt-0.5 size-[18px] shrink-0 text-danger" strokeWidth={1.75} aria-hidden />
            <div>
              <p className="font-medium text-ink">{p ? 'This semester has ended' : 'No current semester'}</p>
              <p className="text-sm text-ink-2">New bills and reports need the running semester to be marked as current.</p>
            </div>
          </div>
          {canSet && (
            <Link to="/admin/academic" className="inline-flex shrink-0 items-center justify-center rounded-full bg-danger px-4 py-2 text-sm font-medium text-white hover:bg-danger/90">
              Set current period
            </Link>
          )}
        </div>
      )}

      <CardFoot to="/admin/academic">Academic setup</CardFoot>
    </Card>
  )
}

/* ── Team ─────────────────────────────────────────────────────────────── */

function TeamCard({ data }: { data: Overview }) {
  const s = data.staff!
  const rows: Array<{ icon: LucideIcon; label: string; value: number; warn?: boolean }> = [
    { icon: UserRoundX, label: 'Yet to sign in for the first time', value: s.never_signed_in },
    ...(s.pending_reset_requests !== null ? [{ icon: KeyRound, label: 'Waiting for a password reset link', value: s.pending_reset_requests, warn: s.pending_reset_requests > 0 }] : []),
    ...(data.failed_sign_ins_7d !== undefined ? [{ icon: ShieldAlert, label: 'Failed sign-ins in the last 7 days', value: data.failed_sign_ins_7d, warn: data.failed_sign_ins_7d > 10 }] : []),
  ]
  return (
    <Card className="flex flex-col">
      <CardHead
        title="Accounts Office team"
        subtitle="Staff who can sign in"
        aside={
          <p className="shrink-0 text-right">
            <span className="figure text-[2.5rem] leading-none font-bold text-ink">{s.active}</span>
            <span className="ml-1 text-md text-ink-3">/active</span>
          </p>
        }
      />

      <div className="mt-5 flex items-center gap-3 rounded-lg bg-accent-deep px-4 py-3.5 text-white">
        <span className="flex size-9 items-center justify-center rounded-full bg-white/15">
          <UserCheck className="size-[18px]" strokeWidth={1.75} aria-hidden />
        </span>
        <p className="text-sm text-brand-pale">
          <span className="font-medium text-white">{data.academic ? `${data.academic.programmes} programme${data.academic.programmes === 1 ? '' : 's'}` : 'Programmes'}</span>
          {data.academic && ` across ${data.academic.departments} department${data.academic.departments === 1 ? '' : 's'} and ${data.academic.levels} levels`}
        </p>
      </div>

      <ul className="mt-4 flex-1 divide-y divide-line">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-3 py-3">
            <span className={cx('flex size-8 shrink-0 items-center justify-center rounded-md', r.warn ? 'bg-warn-soft text-warn' : 'bg-surface-2 text-ink-2')}>
              <r.icon className="size-4" strokeWidth={1.75} aria-hidden />
            </span>
            <span className="flex-1 text-base text-ink-2">{r.label}</span>
            <span className={cx('figure text-lg font-bold', r.warn ? 'text-warn' : 'text-ink')}>{r.value}</span>
          </li>
        ))}
      </ul>

      <CardFoot to="/admin/users">Manage staff accounts</CardFoot>
    </Card>
  )
}

/* ── Day book table ───────────────────────────────────────────────────── */

function DayBook({ data }: { data: Overview }) {
  const entries = data.recent ?? []
  return (
    <Card className="overflow-hidden p-0 sm:p-0">
      <div className="p-5 sm:p-6 sm:pb-4">
        <CardHead
          title="Day book"
          tag={`${entries.length} latest`}
          subtitle="The most recent entries in the audit trail"
          aside={
            data.integrity !== undefined && (
              <span
                className={cx(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
                  data.integrity === null ? 'bg-surface-2 text-ink-2' : data.integrity.intact ? 'bg-accent-soft text-accent' : 'bg-danger-soft text-danger',
                )}
                title={data.integrity ? `Checked ${formatDateTime(data.integrity.checked_at)}` : undefined}
              >
                <ShieldCheck className="size-3.5" strokeWidth={2} aria-hidden />
                {data.integrity === null ? 'Not yet checked' : data.integrity.intact ? 'Trail intact' : 'Trail altered'}
              </span>
            )
          }
        />
      </div>

      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[34rem] text-base">
          <thead>
            <tr className="border-y border-line bg-paper text-left text-sm text-ink-3">
              <th scope="col" className="py-2.5 pr-3 pl-5 font-medium sm:pl-6">Entry</th>
              <th scope="col" className="px-3 py-2.5 font-medium">By</th>
              <th scope="col" className="px-3 py-2.5 font-medium">When</th>
              <th scope="col" className="py-2.5 pr-5 pl-3 text-right font-medium sm:pr-6">Status</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => {
              const failed = isFailureAction(e.action)
              return (
                <tr key={e.id} className="border-b border-line last:border-0 hover:bg-paper/70">
                  <td className="py-3 pr-3 pl-5 sm:pl-6">
                    <div className="flex items-center gap-3">
                      <span className={cx('flex size-8 shrink-0 items-center justify-center rounded-md', failed ? 'bg-danger-soft text-danger' : 'bg-accent-soft text-accent')}>
                        <CalendarClock className="size-4" strokeWidth={1.75} aria-hidden />
                      </span>
                      <span className="text-ink">{describeAction(e.action)}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-ink-2">{e.actor}</td>
                  <td className="px-3 py-3 whitespace-nowrap text-ink-2 tabular">{when(e.occurred_at)}</td>
                  <td className="py-3 pr-5 pl-3 text-right sm:pr-6">
                    <span className={cx('rounded-full px-2.5 py-0.5 text-xs font-medium', failed ? 'bg-danger-soft text-danger' : 'bg-accent-soft text-accent')}>
                      {failed ? 'Refused' : 'Recorded'}
                    </span>
                  </td>
                </tr>
              )
            })}
            {entries.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-sm text-ink-3">
                  Nothing recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="px-5 pb-5 sm:px-6">
        <CardFoot to="/admin/audit">Open the audit trail</CardFoot>
      </div>
    </Card>
  )
}

/* ── Fee collections ──────────────────────────────────────────────────── */

function CollectionsCard() {
  return (
    <Card className="flex flex-col">
      <CardHead title="Fee collections" tag="Not started" subtitle="Assessed, verified and outstanding fees" />
      <div className="mt-5 flex flex-1 flex-col items-start justify-center rounded-lg bg-paper px-5 py-6">
        <span className="flex size-10 items-center justify-center rounded-full bg-surface text-accent shadow-card">
          <WalletCards className="size-5" strokeWidth={1.75} aria-hidden />
        </span>
        <p className="mt-4 font-medium text-ink">Collections appear once billing begins</p>
        <p className="mt-1 text-sm text-ink-2">Totals will be calculated from verified payments only. No figure is shown until real bills and payments exist.</p>
      </div>
    </Card>
  )
}

function when(occurredAt: string): string {
  const d = utc(occurredAt)
  const today = new Date().toLocaleDateString('en-CA', { timeZone: TZ })
  const day = d.toLocaleDateString('en-CA', { timeZone: TZ })
  const time = d.toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' })
  return day === today ? `Today, ${time}` : `${d.toLocaleDateString('en-GB', { timeZone: TZ, day: 'numeric', month: 'short' })}, ${time}`
}
