import { ArrowDown, ArrowRight, ArrowUp, ArrowUpDown, CalendarRange, Check, CircleAlert, KeyRound, ScrollText, ShieldCheck, UserPlus, Users } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { Seal } from '../components/Seal'
import { Alert } from '../components/ui/Alert'
import { cx } from '../lib/cx'
import { setupSteps, type Overview, type SetupStep } from '../lib/dashboard'
import { formatDateTime, greeting } from '../lib/format'
import { useApi } from '../lib/useApi'
import { describeAction, isFailureAction } from './admin/AuditTrail'

const TZ = 'Africa/Accra'
const utc = (s: string) => new Date(s.replace(' ', 'T') + 'Z')
const longDate = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })

/**
 * Dashboard on white. Bordered panels instead of floating cards; colour comes from one focal
 * element (the semester ring) and the staff card. Every figure is real.
 */
export function Dashboard() {
  const { user, institution, can } = useAuth()
  const { data, error, loading } = useApi<Overview>('/dashboard/overview')
  if (!user) return null

  const name = user.full_name.replace(/^(DEMO|Mr|Mrs|Ms|Dr|Prof)\.?\s+/i, '').split(' ')[0]
  const today = new Date().toLocaleDateString('en-GB', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const steps = setupSteps(data, institution, can)

  return (
    <div className="flex flex-col gap-8">
      {/* Header with real actions */}
      <header className="flex flex-col gap-5 border-b border-line pb-7 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-base font-medium text-accent">{today}</p>
          <h1 className="mt-1.5 font-display text-[1.875rem] leading-tight font-bold text-ink sm:text-[2.25rem]">
            {greeting()}, {name}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {can('academic.view') && (
            <Link to="/admin/academic" className="inline-flex h-11 items-center gap-2 rounded-xl border border-line-strong px-4 text-base font-medium text-ink hover:border-accent hover:text-accent">
              <CalendarRange className="size-[18px]" strokeWidth={1.75} aria-hidden />
              Academic setup
            </Link>
          )}
          {can('users.manage') && (
            <Link to="/admin/users" className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-4 text-base font-medium text-white hover:bg-accent-hover">
              <UserPlus className="size-[18px]" strokeWidth={1.75} aria-hidden />
              Add staff member
            </Link>
          )}
        </div>
      </header>

      {error && <Alert tone="danger">{error}</Alert>}
      {loading && !data && <div className="h-72 animate-pulse rounded-2xl border border-line bg-surface-2/50" />}

      {data && (
        <>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,8fr)_minmax(0,5fr)]">
            <SemesterPanel data={data} steps={steps} canSet={can('academic.manage')} />
            <StaffPanel data={data} />
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,8fr)_minmax(0,5fr)]">
            {data.recent && <DayBook data={data} />}
            {steps.length > 0 && <Checklist steps={steps} />}
          </div>
        </>
      )}
    </div>
  )
}

/* ── Building blocks ─────────────────────────────────────────────────── */

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx('rounded-2xl border border-line/80 bg-surface shadow-card', className)}>{children}</section>
}

function PanelHead({ title, note, action }: { title: ReactNode; note?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-6 pt-6">
      <div className="min-w-0">
        <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
        {note && <p className="mt-0.5 text-base text-ink-3">{note}</p>}
      </div>
      {action}
    </div>
  )
}

function TextLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="inline-flex shrink-0 items-center gap-1 text-base font-medium text-accent hover:underline">
      {children}
      <ArrowRight className="size-4" strokeWidth={2} aria-hidden />
    </Link>
  )
}

/* ── Semester: the ring ──────────────────────────────────────────────── */

function Ring({ value, children }: { value: number; children: ReactNode }) {
  const r = 70
  const c = 2 * Math.PI * r
  const pct = Math.min(1, Math.max(0, value))
  return (
    <div className="relative size-44 shrink-0">
      <svg viewBox="0 0 160 160" className="size-full -rotate-90" aria-hidden>
        <circle cx="80" cy="80" r={r} fill="none" stroke="var(--color-surface-2)" strokeWidth="14" />
        <circle
          cx="80"
          cy="80"
          r={r}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  )
}

function SemesterPanel({ data, steps, canSet }: { data: Overview; steps: SetupStep[]; canSet: boolean }) {
  const p = data.period
  const ended = !!p && p.days_left === 0
  const done = steps.filter((s) => s.done).length

  return (
    <Panel>
      <PanelHead title="Current semester" action={<TextLink to="/admin/academic">Manage</TextLink>} />
      <div className="flex flex-col items-center gap-7 px-6 pt-5 pb-6 sm:flex-row sm:items-center">
        <Ring value={p ? p.progress : 0}>
          {p ? (
            ended ? (
              <>
                <span className="font-display text-xl font-bold text-ink">Ended</span>
                <span className="text-sm text-ink-3">{longDate(p.ends_on).replace(/ \d{4}$/, '')}</span>
              </>
            ) : (
              <>
                <span className="figure text-[2.75rem] leading-none font-bold text-ink">{p.days_left}</span>
                <span className="mt-1 text-sm text-ink-3">days left</span>
              </>
            )
          ) : (
            <span className="px-6 text-sm text-ink-3">No current semester</span>
          )}
        </Ring>

        <div className="w-full min-w-0 flex-1">
          {p ? (
            <>
              <p className="font-display text-xl font-bold text-ink">
                {p.semester} <span className="text-ink-3">· {p.year}</span>
              </p>
              <p className="mt-1 text-base text-ink-2">
                {longDate(p.starts_on)} to {longDate(p.ends_on)}
              </p>
            </>
          ) : (
            <p className="font-display text-xl font-bold text-ink">Not set</p>
          )}

          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4">
            <div>
              <dt className="text-sm text-ink-3">Semester elapsed</dt>
              <dd className="figure mt-0.5 text-2xl font-bold text-ink">{p ? Math.round(p.progress * 100) : 0}%</dd>
            </div>
            {steps.length > 0 && (
              <div>
                <dt className="text-sm text-ink-3">System setup</dt>
                <dd className="figure mt-0.5 text-2xl font-bold text-ink">
                  {done}
                  <span className="text-lg text-ink-3">/{steps.length}</span>
                </dd>
              </div>
            )}
          </dl>

          {(!p || ended) && (
            <div className="mt-5 flex flex-col gap-3 rounded-xl bg-danger-soft px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex gap-2.5 text-base text-ink">
                <CircleAlert className="mt-0.5 size-[18px] shrink-0 text-danger" strokeWidth={1.75} aria-hidden />
                <span>
                  <span className="font-semibold">{p ? 'This semester has ended.' : 'No current semester.'}</span> Mark the running semester as current before billing.
                </span>
              </p>
              {canSet && (
                <Link to="/admin/academic" className="inline-flex shrink-0 items-center justify-center rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-white hover:bg-danger/90">
                  Update
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </Panel>
  )
}

/* ── Staff ────────────────────────────────────────────────────────────── */

function StaffPanel({ data }: { data: Overview }) {
  const { user, institution } = useAuth()
  if (!user) return null
  const s = data.staff

  return (
    <Panel className="flex flex-col">
      <PanelHead title="Your staff card" action={s && <TextLink to="/admin/users">Staff</TextLink>} />
      <div className="px-6 pt-5">
        <div className="relative overflow-hidden rounded-2xl bg-accent-deep p-5 text-white">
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
          <p className="relative mt-7 text-xs tracking-[0.18em] text-brand-pale/80 uppercase">{user.role.name}</p>
          <p className="relative mt-1 truncate font-display text-lg font-bold tracking-wide">{user.full_name}</p>
        </div>
      </div>

      {s && (
        <dl className="mt-auto grid grid-cols-2 divide-x divide-line border-t border-line">
          <div className="px-6 py-4">
            <dt className="flex items-center gap-1.5 text-sm text-ink-3">
              <Users className="size-4" strokeWidth={1.75} aria-hidden /> Active staff
            </dt>
            <dd className="figure mt-1 text-2xl font-bold text-ink">{s.active}</dd>
            <dd className="text-sm text-ink-3">{s.never_signed_in > 0 ? `${s.never_signed_in} yet to sign in` : 'all signed in'}</dd>
          </div>
          {s.pending_reset_requests !== null && (
            <div className="px-6 py-4">
              <dt className="flex items-center gap-1.5 text-sm text-ink-3">
                <KeyRound className="size-4" strokeWidth={1.75} aria-hidden /> Reset requests
              </dt>
              <dd className={cx('figure mt-1 text-2xl font-bold', s.pending_reset_requests > 0 ? 'text-warn' : 'text-ink')}>{s.pending_reset_requests}</dd>
              <dd className="text-sm text-ink-3">{s.pending_reset_requests > 0 ? 'waiting for a link' : 'none waiting'}</dd>
            </div>
          )}
        </dl>
      )}
      {!s && <div className="h-6" />}
    </Panel>
  )
}

/* ── Day book ─────────────────────────────────────────────────────────── */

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
        <button type="button" onClick={() => setSort({ key, dir: active && sort.dir === 'desc' ? 'asc' : 'desc' })} className={cx('inline-flex items-center gap-1.5 hover:text-ink', active ? 'text-ink' : 'text-ink-3')}>
          {label}
          <Icon className="size-3.5" strokeWidth={2} aria-hidden />
        </button>
      </th>
    )
  }

  return (
    <Panel className="overflow-hidden">
      <PanelHead
        title={
          <span className="flex items-center gap-2">
            Day book
            <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-semibold text-ink-2">{rows.length} latest</span>
          </span>
        }
        note="The most recent entries in the audit trail"
        action={
          data.integrity !== undefined && (
            <span
              className={cx('inline-flex items-center gap-1.5 text-sm font-medium', data.integrity?.intact ? 'text-accent' : data.integrity ? 'text-danger' : 'text-ink-3')}
              title={data.integrity ? `Checked ${formatDateTime(data.integrity.checked_at)}` : undefined}
            >
              <ShieldCheck className="size-4" strokeWidth={1.75} aria-hidden />
              {data.integrity === null ? 'Not yet checked' : data.integrity.intact ? 'Trail intact' : 'Trail altered'}
            </span>
          )
        }
      />
      <div className="relative mt-5 overflow-x-auto">
        <table className="w-full min-w-[34rem] text-base">
          <thead>
            <tr className="border-y border-line bg-surface-2/60 text-left text-sm">
              {header('entry', 'Entry', 'pr-3 pl-6')}
              {header('by', 'By', 'px-3')}
              {header('when', 'When', 'px-3')}
              <th scope="col" className="py-3 pr-6 pl-3 text-right font-medium text-ink-3">
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => {
              const failed = isFailureAction(e.action)
              return (
                <tr key={e.id} className="border-b border-line last:border-0 hover:bg-surface-2/50">
                  <td className="py-3 pr-3 pl-6">
                    <span className="flex items-center gap-3">
                      <ScrollText className="size-[18px] shrink-0 text-ink-3" strokeWidth={1.75} aria-hidden />
                      <span className="font-medium text-ink">{describeAction(e.action)}</span>
                    </span>
                  </td>
                  <td className="px-3 py-3 text-ink-2">{e.actor}</td>
                  <td className="px-3 py-3 whitespace-nowrap text-ink-2 tabular">{when(e.occurred_at)}</td>
                  <td className="py-3 pr-6 pl-3 text-right">
                    <span className={cx('inline-flex items-center gap-1.5 text-sm font-medium', failed ? 'text-danger' : 'text-accent')}>
                      <span className={cx('size-1.5 rounded-full', failed ? 'bg-danger' : 'bg-accent')} aria-hidden />
                      {failed ? 'Refused' : 'Recorded'}
                    </span>
                  </td>
                </tr>
              )
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-10 text-center text-ink-3">
                  Nothing recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-line px-6 py-4">
        <TextLink to="/admin/audit">Open the audit trail</TextLink>
      </div>
    </Panel>
  )
}

/* ── Checklist ────────────────────────────────────────────────────────── */

function Checklist({ steps }: { steps: SetupStep[] }) {
  const done = steps.filter((s) => s.done).length
  const pct = Math.round((done / steps.length) * 100)
  return (
    <Panel>
      <PanelHead title="Getting the system ready" note={done === steps.length ? 'Everything is set up.' : `${done} of ${steps.length} steps done`} />
      <div className="px-6 pt-4">
        <div className="h-2 rounded-full bg-surface-2" role="progressbar" aria-label="Setup progress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <ol className="px-3 pt-3 pb-4">
        {steps.map((s, i) => (
          <li key={s.label}>
            <Link to={s.to} className="group flex items-center gap-3.5 rounded-xl px-3 py-3 hover:bg-surface-2/60">
              <span
                className={cx(
                  'flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
                  s.done ? 'bg-accent text-white' : 'border border-line-strong text-ink-3',
                )}
              >
                {s.done ? <Check className="size-4" strokeWidth={3} aria-hidden /> : i + 1}
              </span>
              <span className={cx('flex-1 text-base', s.done ? 'text-ink-3 line-through decoration-line-strong' : 'font-medium text-ink')}>{s.label}</span>
              {!s.done && <ArrowRight className="size-4 text-ink-3 group-hover:text-accent" aria-hidden />}
              <span className="sr-only">{s.done ? '(done)' : '(to do)'}</span>
            </Link>
          </li>
        ))}
      </ol>
    </Panel>
  )
}

function when(occurredAt: string): string {
  const d = utc(occurredAt)
  const today = new Date().toLocaleDateString('en-CA', { timeZone: TZ })
  const day = d.toLocaleDateString('en-CA', { timeZone: TZ })
  const time = d.toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' })
  return day === today ? `Today, ${time}` : `${d.toLocaleDateString('en-GB', { timeZone: TZ, day: 'numeric', month: 'short' })}, ${time}`
}
