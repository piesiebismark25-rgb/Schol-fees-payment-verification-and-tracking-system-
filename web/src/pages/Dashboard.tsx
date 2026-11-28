import { ArrowDown, ArrowUp, ArrowUpDown, ArrowUpRight, CircleAlert, KeyRound, ScrollText, ShieldCheck, Users } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { Seal } from '../components/Seal'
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
 * Dashboard. Format: big page title, two large rounded cards (current semester; your staff card
 * with the team figures), then a sortable table card (day book). All figures are real.
 */
export function Dashboard() {
  const { user, institution, can } = useAuth()
  const { data, error, loading } = useApi<Overview>('/dashboard/overview')
  if (!user) return null

  const name = user.full_name.replace(/^(DEMO|Mr|Mrs|Ms|Dr|Prof)\.?\s+/i, '').split(' ')[0]
  const today = new Date().toLocaleDateString('en-GB', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const steps = setupSteps(data, institution, can)

  return (
    <div className="flex flex-col gap-7">
      <header>
        <p className="text-base font-medium text-accent">{today}</p>
        <h1 className="mt-1.5 font-display text-[1.875rem] leading-tight font-bold text-ink sm:text-[2.25rem]">
          {greeting()}, {name}
        </h1>
      </header>

      {error && <Alert tone="danger">{error}</Alert>}

      {loading && !data && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-[1.25rem] bg-surface shadow-card" />
          <div className="h-80 animate-pulse rounded-[1.25rem] bg-surface shadow-card" />
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <SemesterCard data={data} steps={{ done: steps.filter((s) => s.done).length, total: steps.length }} canSet={can('academic.manage')} />
            <StaffCard data={data} />
          </div>
          {data.recent && <DayBook data={data} />}
        </>
      )}
    </div>
  )
}

/* ── Card shell ───────────────────────────────────────────────────────── */

function Card({ children, className, flush = false }: { children: ReactNode; className?: string; /** no inner padding (for tables) */ flush?: boolean }) {
  return <section className={cx('rounded-[1.25rem] border border-line/60 bg-surface shadow-card', !flush && 'p-6 sm:p-7', className)}>{children}</section>
}

function Tag({ children, tone = 'accent' }: { children: ReactNode; tone?: 'accent' | 'danger' | 'neutral' }) {
  return (
    <span
      className={cx(
        'rounded-full px-2.5 py-0.5 text-xs font-semibold',
        tone === 'accent' && 'bg-accent-soft text-accent',
        tone === 'danger' && 'bg-danger-soft text-danger',
        tone === 'neutral' && 'bg-surface-2 text-ink-2',
      )}
    >
      {children}
    </span>
  )
}

function FooterLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <div className="mt-6 flex justify-end border-t border-line pt-4">
      <Link to={to} className="inline-flex items-center gap-1.5 text-base font-semibold text-accent hover:underline">
        {children}
        <ArrowUpRight className="size-[18px]" strokeWidth={2} aria-hidden />
      </Link>
    </div>
  )
}

function Bar({ label, value }: { label: string; value: number }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <p className="text-base text-ink-2">{label}</p>
        <p className="text-base font-semibold text-ink tabular">{pct}%</p>
      </div>
      <div className="mt-2 h-2.5 rounded-full bg-surface-2" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/* ── Current semester ─────────────────────────────────────────────────── */

function SemesterCard({ data, steps, canSet }: { data: Overview; steps: { done: number; total: number }; canSet: boolean }) {
  const p = data.period
  const ended = !!p && p.days_left === 0
  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-bold text-ink">{p ? p.semester : 'Current semester'}</h2>
            <Tag tone={!p ? 'neutral' : ended ? 'danger' : 'accent'}>{!p ? 'Not set' : ended ? 'Ended' : p.year}</Tag>
          </div>
          <p className="mt-1 text-base text-ink-3">{p ? `${shortDate(p.starts_on)} – ${shortDate(p.ends_on)}` : 'No academic period is marked as current'}</p>
        </div>
        {p && !ended && (
          <p className="shrink-0 whitespace-nowrap">
            <span className="figure text-[2.75rem] leading-none font-bold text-ink">{p.days_left}</span>
            <span className="ml-1 text-lg text-ink-3">/days</span>
          </p>
        )}
      </div>

      <div className="mt-7 flex flex-col gap-5">
        {p && <Bar label={ended ? 'Semester completed' : 'Semester time elapsed'} value={p.progress} />}
        {steps.total > 0 && <Bar label={`System setup · ${steps.done} of ${steps.total} steps done`} value={steps.done / steps.total} />}
      </div>

      {(!p || ended) && (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-danger/15 bg-danger-soft px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <CircleAlert className="mt-0.5 size-5 shrink-0 text-danger" strokeWidth={1.75} aria-hidden />
            <div>
              <p className="font-semibold text-ink">{p ? 'Semester has ended' : 'No current semester'}</p>
              <p className="text-sm text-ink-2">Mark the running semester as current before billing.</p>
            </div>
          </div>
          {canSet && (
            <Link to="/admin/academic" className="inline-flex shrink-0 items-center justify-center rounded-full bg-danger px-5 py-2.5 text-sm font-semibold text-white hover:bg-danger/90">
              Update
            </Link>
          )}
        </div>
      )}

      <FooterLink to="/admin/academic">Academic setup</FooterLink>
    </Card>
  )
}

/* ── Your staff card ──────────────────────────────────────────────────── */

function StaffCard({ data }: { data: Overview }) {
  const { user, institution } = useAuth()
  if (!user) return null
  const s = data.staff

  return (
    <Card className="flex flex-col">
      <h2 className="font-display text-lg font-bold text-ink">Your staff card</h2>
      <p className="mt-1 text-base text-ink-3">Signed in as {user.role.name}</p>

      {/* Card visual: real identity, styled like an access card */}
      <div className="relative mt-5 overflow-hidden rounded-2xl bg-accent-deep p-5 text-white shadow-float">
        <svg className="pointer-events-none absolute inset-0 h-full w-full text-white/[0.07]" aria-hidden>
          <defs>
            <pattern id="card-lines" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
              <path d="M0 11h22" stroke="currentColor" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#card-lines)" />
        </svg>
        <div className="relative flex items-start justify-between">
          <div>
            <p className="font-display text-lg font-bold">{institution.short_name || 'KNTC'}</p>
            <p className="text-xs text-brand-pale/80">Accounts Office</p>
          </div>
          <Seal size="sm" className="ring-0" />
        </div>
        <p className="relative mt-8 text-xs tracking-[0.18em] text-brand-pale/80 uppercase">{user.role.name}</p>
        <div className="relative mt-1 flex items-end justify-between gap-4">
          <p className="truncate font-display text-lg font-bold tracking-wide">{user.full_name}</p>
          <p className="shrink-0 rounded-md bg-white/15 px-2 py-0.5 text-xs font-semibold">STAFF</p>
        </div>
      </div>

      {s && (
        <ul className="mt-4 flex flex-col gap-2.5">
          <Fact icon={Users} title={`${s.active} active staff account${s.active === 1 ? '' : 's'}`} detail={s.never_signed_in > 0 ? `${s.never_signed_in} yet to sign in for the first time` : 'Everyone has signed in'} />
          {s.pending_reset_requests !== null && (
            <Fact
              icon={KeyRound}
              title={`${s.pending_reset_requests} password reset request${s.pending_reset_requests === 1 ? '' : 's'}`}
              detail={s.pending_reset_requests === 0 ? 'Nothing waiting' : 'Waiting for a reset link'}
              warn={s.pending_reset_requests > 0}
            />
          )}
        </ul>
      )}

      <div className="mt-auto">{s && <FooterLink to="/admin/users">Manage staff accounts</FooterLink>}</div>
    </Card>
  )
}

function Fact({ icon: Icon, title, detail, warn = false }: { icon: typeof Users; title: string; detail: string; warn?: boolean }) {
  return (
    <li className="flex items-center gap-3.5 rounded-2xl border border-line px-4 py-3">
      <span className={cx('flex size-10 shrink-0 items-center justify-center rounded-xl', warn ? 'bg-warn-soft text-warn' : 'bg-accent-soft text-accent')}>
        <Icon className="size-5" strokeWidth={1.75} aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block font-semibold text-ink">{title}</span>
        <span className="block text-sm text-ink-3">{detail}</span>
      </span>
    </li>
  )
}

/* ── Day book table ───────────────────────────────────────────────────── */

type SortKey = 'entry' | 'by' | 'when'

function DayBook({ data }: { data: Overview }) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'when', dir: 'desc' })
  const rows = useMemo(() => {
    const list = [...(data.recent ?? [])]
    const val = (e: (typeof list)[number]) => (sort.key === 'entry' ? describeAction(e.action) : sort.key === 'by' ? e.actor : e.occurred_at)
    list.sort((a, b) => val(a).localeCompare(val(b)) * (sort.dir === 'asc' ? 1 : -1))
    return list
  }, [data.recent, sort])

  const header = (key: SortKey, label: string, className?: string) => {
    const active = sort.key === key
    const Icon = !active ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown
    return (
      <th scope="col" className={cx('py-3 font-medium', className)} aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
        <button
          type="button"
          onClick={() => setSort({ key, dir: active && sort.dir === 'desc' ? 'asc' : 'desc' })}
          className={cx('inline-flex items-center gap-1.5 hover:text-ink', active ? 'text-ink' : 'text-ink-3')}
        >
          {label}
          <Icon className="size-3.5" strokeWidth={2} aria-hidden />
        </button>
      </th>
    )
  }

  return (
    <Card flush className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-4 px-6 pt-6 sm:px-7 sm:pt-7">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-lg font-bold text-ink">Day book</h2>
            <Tag>{rows.length} latest</Tag>
          </div>
          <p className="mt-1 text-base text-ink-3">Here you will see the latest entries in the audit trail.</p>
        </div>
        {data.integrity !== undefined && (
          <span
            className={cx(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium',
              data.integrity === null ? 'border-line text-ink-2' : data.integrity.intact ? 'border-accent/25 text-accent' : 'border-danger/30 text-danger',
            )}
            title={data.integrity ? `Checked ${formatDateTime(data.integrity.checked_at)}` : undefined}
          >
            <ShieldCheck className="size-4" strokeWidth={1.75} aria-hidden />
            {data.integrity === null ? 'Not yet checked' : data.integrity.intact ? 'Trail intact' : 'Trail altered'}
          </span>
        )}
      </div>

      <div className="relative mt-5 overflow-x-auto">
        <table className="w-full min-w-[36rem] text-base">
          <thead>
            <tr className="border-y border-line bg-paper text-left text-sm">
              {header('entry', 'Entry', 'pr-3 pl-6 sm:pl-7')}
              {header('by', 'By', 'px-3')}
              {header('when', 'When', 'px-3')}
              <th scope="col" className="py-3 pr-6 pl-3 text-right font-medium text-ink-3 sm:pr-7">
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => {
              const failed = isFailureAction(e.action)
              return (
                <tr key={e.id} className="border-b border-line last:border-0 hover:bg-paper/70">
                  <td className="py-3.5 pr-3 pl-6 sm:pl-7">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-ink-2">
                        <ScrollText className="size-[18px]" strokeWidth={1.75} aria-hidden />
                      </span>
                      <span className="font-medium text-ink">{describeAction(e.action)}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-ink-2">{e.actor}</td>
                  <td className="px-3 py-3.5 whitespace-nowrap text-ink-2 tabular">{when(e.occurred_at)}</td>
                  <td className="py-3.5 pr-6 pl-3 text-right sm:pr-7">
                    <Tag tone={failed ? 'danger' : 'accent'}>{failed ? 'Refused' : 'Recorded'}</Tag>
                  </td>
                </tr>
              )
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-7 py-10 text-center text-ink-3">
                  Nothing recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="px-6 pb-6 sm:px-7">
        <FooterLink to="/admin/audit">Open the audit trail</FooterLink>
      </div>
    </Card>
  )
}

function when(occurredAt: string): string {
  const d = utc(occurredAt)
  return d.toLocaleString('en-GB', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
