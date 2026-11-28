import {
  ArrowRight,
  CalendarPlus,
  CircleCheck,
  KeyRound,
  Landmark,
  LibraryBig,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Users,
  WalletCards,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { ActivityChart, type ActivityDay } from '../components/charts/ActivityChart'
import { Seal } from '../components/Seal'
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

export function Dashboard() {
  const { user, can } = useAuth()
  const { data, error, loading } = useApi<Overview>('/dashboard/overview')
  if (!user) return null

  const today = new Date().toLocaleDateString('en-GB', { timeZone: 'Africa/Accra', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const firstName = user.full_name.replace(/^(DEMO|Mr|Mrs|Ms|Dr|Prof)\.?\s+/i, '').split(' ')[0]

  return (
    <div className="flex flex-col gap-6">
      {/* Welcome banner */}
      <section className="relative overflow-hidden rounded-xl bg-accent-deep px-6 py-6 text-white sm:px-8 sm:py-7">
        <Seal size="lg" className="pointer-events-none absolute -top-6 -right-6 opacity-[0.07] ring-0 sm:-right-2" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm text-brand-pale">{today}</p>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              {greeting()}, {firstName}
            </h1>
            <p className="mt-1 text-base text-white/75">Here is what is happening in the Accounts Office.</p>
          </div>
          <PeriodCard period={data?.period ?? null} loading={loading} canSet={can('academic.manage')} />
        </div>
      </section>

      {error && <Alert tone="danger">{error}</Alert>}

      {/* Key numbers */}
      <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data?.staff && (
          <Stat
            icon={Users}
            label="Active staff accounts"
            value={data.staff.active}
            note={data.staff.never_signed_in > 0 ? `${data.staff.never_signed_in} not signed in yet` : 'All have signed in'}
            to="/admin/users"
          />
        )}
        {data?.academic && (
          <Stat
            icon={LibraryBig}
            label="Active programmes"
            value={data.academic.programmes}
            note={`${data.academic.departments} departments · ${data.academic.levels} levels`}
            to="/admin/academic"
          />
        )}
        {data?.failed_sign_ins_7d !== undefined && (
          <Stat
            icon={ShieldAlert}
            label="Failed sign-ins, 7 days"
            value={data.failed_sign_ins_7d}
            note={data.failed_sign_ins_7d === 0 ? 'No failed attempts' : 'Review in the audit trail'}
            tone={data.failed_sign_ins_7d > 10 ? 'warn' : 'neutral'}
            to="/admin/audit"
          />
        )}
        {data?.staff && data.staff.pending_reset_requests !== null && (
          <Stat
            icon={KeyRound}
            label="Password reset requests"
            value={data.staff.pending_reset_requests}
            note={data.staff.pending_reset_requests === 0 ? 'Nothing waiting' : 'Waiting for a reset link'}
            tone={data.staff.pending_reset_requests > 0 ? 'warn' : 'neutral'}
            to="/admin/users"
          />
        )}
        {loading && !data && Array.from({ length: 4 }, (_, i) => <div key={i} className="h-[7.5rem] animate-pulse rounded-lg bg-surface shadow-card" />)}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* Activity */}
        {data?.activity ? (
          <Card
            title="System activity"
            subtitle="Sign-ins and recorded changes per day, last 14 days"
            action={<CardLink to="/admin/audit">Audit trail</CardLink>}
          >
            <ActivityChart days={data.activity} />
          </Card>
        ) : (
          <CollectionsPlaceholder />
        )}

        {/* Recent */}
        {data?.recent ? (
          <Card title="Recent activity" action={<CardLink to="/admin/audit">View all</CardLink>}>
            {data.recent.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-3">Nothing recorded yet.</p>
            ) : (
              <ol className="-my-1">
                {data.recent.map((e) => (
                  <li key={e.id} className="flex items-start gap-3 py-2.5">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft font-display text-xs font-bold text-accent" aria-hidden>
                      {initials(e.actor)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cx('truncate text-base', isFailureAction(e.action) ? 'text-danger' : 'text-ink')}>{describeAction(e.action)}</p>
                      <p className="truncate text-sm text-ink-3">
                        {e.actor} · {timeAgo(e.occurred_at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        ) : (
          <QuickActions />
        )}
      </div>

      {data?.activity && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <CollectionsPlaceholder />
          <div className="flex flex-col gap-6">
            {data.integrity !== undefined && <IntegrityCard integrity={data.integrity} />}
            <QuickActions />
          </div>
        </div>
      )}
    </div>
  )
}

function PeriodCard({ period, loading, canSet }: { period: Overview['period']; loading: boolean; canSet: boolean }) {
  if (loading && !period) return <div className="h-[5.5rem] w-full animate-pulse rounded-lg bg-white/10 md:w-80" />
  if (!period) {
    return (
      <div className="rounded-lg bg-white/10 px-4 py-3.5 md:w-80">
        <p className="font-medium">No current academic period</p>
        {canSet ? (
          <Link to="/admin/academic" className="mt-1 inline-flex items-center gap-1 text-sm text-brand-pale hover:text-white">
            Set it in Academic setup <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        ) : (
          <p className="mt-1 text-sm text-brand-pale">An administrator needs to set it.</p>
        )}
      </div>
    )
  }
  const pct = Math.round(period.progress * 100)
  return (
    <div className="rounded-lg bg-white/10 px-4 py-3.5 md:w-80">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-medium">
          {period.semester} · {period.year}
        </p>
        <p className="text-sm text-brand-pale tabular">{pct}%</p>
      </div>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Semester progress">
        <div className="h-full rounded-full bg-brand-bright" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-sm text-brand-pale">{period.days_left === 0 ? 'Semester has ended' : `${period.days_left} days left in the semester`}</p>
    </div>
  )
}

function Stat({
  icon: Icon,
  label,
  value,
  note,
  tone = 'neutral',
  to,
}: {
  icon: LucideIcon
  label: string
  value: number
  note: string
  tone?: 'neutral' | 'warn'
  to: string
}) {
  return (
    <Link to={to} className="group rounded-lg border border-line bg-surface p-5 shadow-card transition-[border-color,box-shadow] hover:border-accent/40 hover:shadow-float">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-ink-2">{label}</p>
        <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-md', tone === 'warn' ? 'bg-warn-soft text-warn' : 'bg-accent-soft text-accent')}>
          <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden />
        </span>
      </div>
      <p className="figure mt-1 text-3xl font-bold text-ink">{value.toLocaleString()}</p>
      <p className={cx('mt-1 text-sm', tone === 'warn' ? 'text-warn' : 'text-ink-3')}>{note}</p>
    </Link>
  )
}

function Card({ title, subtitle, action, children }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-surface p-5 shadow-card sm:p-6">
      <header className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-md font-bold text-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-ink-3">{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}

function CardLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-accent hover:underline">
      {children} <ArrowRight className="size-3.5" aria-hidden />
    </Link>
  )
}

/** Honest placeholder: collection figures arrive with billing and payments (Phases 4–5). */
function CollectionsPlaceholder() {
  return (
    <Card title="Fee collections" subtitle="Assessed, verified and outstanding fees for the current period">
      <div className="flex flex-col items-center rounded-md border border-dashed border-line-strong bg-paper px-6 py-10 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft">
          <WalletCards className="size-6 text-accent" strokeWidth={1.75} aria-hidden />
        </span>
        <p className="mt-3 font-medium text-ink">Collections appear here once billing starts</p>
        <p className="mt-1 max-w-[26rem] text-sm text-ink-2">
          Totals will be calculated from verified payments only. Nothing is shown until real bills and payments exist.
        </p>
      </div>
    </Card>
  )
}

function IntegrityCard({ integrity }: { integrity: { checked_at: string; intact: boolean } | null }) {
  const ok = integrity?.intact
  return (
    <Link
      to="/admin/audit"
      className={cx(
        'flex items-center gap-4 rounded-lg border p-5 shadow-card transition-colors',
        integrity === null ? 'border-line bg-surface hover:border-accent/40' : ok ? 'border-accent/30 bg-accent-soft hover:border-accent' : 'border-danger/40 bg-danger-soft',
      )}
    >
      <span className={cx('flex size-11 shrink-0 items-center justify-center rounded-full', ok ? 'bg-accent text-white' : integrity === null ? 'bg-surface-2 text-ink-2' : 'bg-danger text-white')}>
        {ok ? <CircleCheck className="size-5" strokeWidth={2} /> : <ShieldCheck className="size-5" strokeWidth={1.75} />}
      </span>
      <div className="min-w-0">
        <p className="font-medium text-ink">{integrity === null ? 'Audit trail not checked yet' : ok ? 'Audit trail intact' : 'Audit trail altered'}</p>
        <p className="text-sm text-ink-2">{integrity === null ? 'Run a check from the audit trail page.' : `Last checked ${formatDateTime(integrity.checked_at)}`}</p>
      </div>
    </Link>
  )
}

function QuickActions() {
  const { can } = useAuth()
  const actions: Array<{ to: string; label: string; icon: LucideIcon; show: boolean }> = [
    { to: '/admin/users', label: 'Add a staff member', icon: UserPlus, show: can('users.manage') },
    { to: '/admin/academic', label: 'Set up the academic year', icon: CalendarPlus, show: can('academic.manage') },
    { to: '/admin/settings', label: 'Institution settings', icon: Landmark, show: can('settings.view') },
    { to: '/account/password', label: 'Change your password', icon: KeyRound, show: true },
  ]
  return (
    <Card title="Quick actions">
      <ul className="-mx-2 flex flex-col">
        {actions
          .filter((a) => a.show)
          .map((a) => (
            <li key={a.label}>
              <Link to={a.to} className="group flex items-center gap-3 rounded-md px-2 py-2.5 hover:bg-accent-soft">
                <span className="flex size-8 items-center justify-center rounded-md bg-surface-2 text-accent group-hover:bg-white">
                  <a.icon className="size-4" strokeWidth={1.75} aria-hidden />
                </span>
                <span className="flex-1 text-base text-ink">{a.label}</span>
                <ArrowRight className="size-4 text-ink-3 group-hover:text-accent" aria-hidden />
              </Link>
            </li>
          ))}
      </ul>
    </Card>
  )
}

function initials(name: string): string {
  const parts = name.replace(/^(DEMO|Mr|Mrs|Ms|Dr|Prof)\.?\s+/i, '').split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '·'
}

function timeAgo(utc: string): string {
  const then = new Date(utc.replace(' ', 'T') + 'Z').getTime()
  const mins = Math.round((Date.now() - then) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs} h ago`
  return formatDateTime(utc)
}
