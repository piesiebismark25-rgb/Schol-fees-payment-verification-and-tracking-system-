import { ArrowRight, Link2, ScrollText, ShieldAlert, ShieldCheck, X } from 'lucide-react'
import { Fragment, useEffect, useMemo, useState } from 'react'
import { Avatar } from '../../components/ui/Avatar'
import { Banner } from '../../components/ui/Banner'
import { Button } from '../../components/ui/Button'
import { DataTable, TableSearch, type PageMeta } from '../../components/ui/DataTable'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'
import { Select } from '../../components/ui/Select'
import { Tag, tagTones } from '../../components/ui/Tag'
import { useToast } from '../../components/ui/Toast'
import { describeAction, GROUP_LABELS, isFailureAction, kindOf } from '../../lib/activity'
import { api } from '../../lib/api'
import { cx } from '../../lib/cx'
import { useApi } from '../../lib/useApi'

// Kept for older imports; the helpers now live in lib/activity.
export { describeAction, isFailureAction }

interface Entry {
  id: number
  occurred_at: string
  actor: { id: number | null; name: string; role: string }
  action: string
  entity: { type: string; id: string } | null
  ip_address: string | null
  details: Record<string, unknown> | null
}

interface Check {
  intact: boolean
  entries_checked: number
  first_broken_id: number | null
}

const TZ = 'Africa/Accra'
const utc = (s: string) => new Date(s.replace(' ', 'T') + 'Z')
const dateText = (s: string) => utc(s).toLocaleDateString('en-GB', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' })
const timeText = (s: string) => utc(s).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' })
const roleText = (slug: string) => slug.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())

const ENTITY: Record<string, string> = { user: 'Account', department: 'Department', programme: 'Programme', level: 'Level', academic_year: 'Academic year', semester: 'Semester', student: 'Student' }

const dateInput =
  'h-10 w-full rounded-[10px] border border-line-strong bg-surface px-3 text-base text-ink-2 hover:border-ink-3 focus:border-accent focus:shadow-[0_0_0_3px_var(--color-accent-soft)] focus:outline-none sm:w-40'

export function AuditTrail() {
  const toast = useToast()
  const [group, setGroup] = useState('')
  const [actor, setActor] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [debouncedActor, setDebouncedActor] = useState('')
  const [check, setCheck] = useState<(Check & { at: Date }) | null>(null)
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
  const filtered = Boolean(group || debouncedActor || from || to)

  const verify = async () => {
    setChecking(true)
    try {
      const res = await api.post<Check>('/audit-logs/verify')
      setCheck({ ...res, at: new Date() })
      void reload()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'The check could not run.', 'danger')
    } finally {
      setChecking(false)
    }
  }

  const clear = () => {
    setGroup('')
    setActor('')
    setFrom('')
    setTo('')
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Audit trail" description="Every sign-in, change and approval, in order. Entries cannot be edited or removed." />

      <Seal check={check} checking={checking} total={filtered ? undefined : data?.meta.total} onCheck={verify} />

      <DataTable<Entry>
        caption="Audit entries, newest first"
        loading={loading}
        error={error}
        onRetry={reload}
        rows={data?.entries ?? []}
        rowKey={(e) => e.id}
        meta={data?.meta}
        onPage={setPage}
        toolbar={
          <div className="flex w-full flex-col gap-3 xl:flex-row xl:items-center">
            <TableSearch value={actor} onChange={setActor} placeholder="Search by person’s name" label="Person" />
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Select
                compact
                aria-label="Activity"
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                placeholder="All activity"
                options={(data?.action_groups ?? []).map((g) => ({ value: g, label: GROUP_LABELS[g] ?? g }))}
                className="sm:w-56"
              />
              <div className="flex items-center gap-2">
                <input type="date" aria-label="From date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={dateInput} />
                <span className="text-sm text-ink-3" aria-hidden>
                  to
                </span>
                <input type="date" aria-label="To date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={dateInput} />
              </div>
              {filtered && (
                <Button onClick={clear} icon={<X className="size-4" strokeWidth={1.75} aria-hidden />}>
                  Clear
                </Button>
              )}
            </div>
          </div>
        }
        empty={
          <EmptyState icon={ScrollText} title={filtered ? 'No entries match these filters' : 'Nothing recorded yet'} action={filtered && <Button size="sm" onClick={clear}>Clear filters</Button>}>
            {filtered ? 'Widen the date range or clear the filters.' : 'Sign-ins and changes are recorded here as they happen.'}
          </EmptyState>
        }
        expand={(e) => (e.details || e.ip_address ? <Details entry={e} /> : null)}
        columns={[
          {
            key: 'when',
            header: 'When',
            className: 'w-px whitespace-nowrap',
            cell: (e) => (
              <span className="block py-2 tabular">
                <span className="block text-ink">{timeText(e.occurred_at)}</span>
                <span className="block text-sm text-ink-3">{dateText(e.occurred_at)}</span>
              </span>
            ),
          },
          {
            key: 'what',
            header: 'Activity',
            cell: (e) => {
              const k = kindOf(e.action)
              const failed = isFailureAction(e.action)
              return (
                <span className="flex min-w-0 items-center gap-3">
                  <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-[10px]', tagTones[k.tone].chip)}>
                    <k.icon className="size-[18px]" strokeWidth={1.75} aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className={cx('block font-medium', failed ? 'text-danger' : 'text-ink')}>{describeAction(e.action)}</span>
                    {e.entity && e.entity.id && ENTITY[e.entity.type] && !(e.entity.type === 'user' && String(e.actor.id) === e.entity.id) && (
                      <span className="block truncate text-sm text-ink-3">
                        {ENTITY[e.entity.type]} #{e.entity.id}
                      </span>
                    )}
                  </span>
                </span>
              )
            },
          },
          {
            key: 'who',
            header: 'Person',
            hideBelow: 'md',
            cell: (e) => (
              <span className="flex min-w-0 items-center gap-3">
                <Avatar name={e.actor.name} size="sm" />
                <span className="min-w-0">
                  <span className="block truncate text-ink">{e.actor.name}</span>
                  <span className="block truncate text-sm text-ink-3">{roleText(e.actor.role)}</span>
                </span>
              </span>
            ),
          },
          {
            key: 'type',
            header: 'Type',
            hideBelow: 'lg',
            cell: (e) => {
              const k = kindOf(e.action)
              return <Tag tone={k.tone}>{k.label}</Tag>
            },
          },
          {
            key: 'id',
            header: 'Entry',
            align: 'right',
            hideBelow: 'md',
            className: 'w-px',
            cell: (e) => <span className="font-mono text-sm text-ink-3">#{e.id}</span>,
          },
        ]}
      />
    </div>
  )
}

/** The chain-of-seals explanation and the integrity check, with its result. */
function Seal({ check, checking, total, onCheck }: { check: (Check & { at: Date }) | null; checking: boolean; total?: number; onCheck: () => void }) {
  const broken = check && !check.intact
  const ok = check?.intact
  return (
    <section
      aria-label="Audit trail integrity"
      className={cx(
        'flex flex-col gap-5 rounded-2xl border bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:p-6',
        broken ? 'border-danger/40' : ok ? 'border-accent/40' : 'border-line',
      )}
    >
      <span className={cx('flex size-14 shrink-0 items-center justify-center rounded-2xl', broken ? 'bg-danger-soft text-danger' : 'bg-accent-soft text-accent')}>
        {broken ? <ShieldAlert className="size-7" strokeWidth={1.75} aria-hidden /> : <ShieldCheck className="size-7" strokeWidth={1.75} aria-hidden />}
      </span>
      <div className="min-w-0 flex-1" role={check ? (broken ? 'alert' : 'status') : undefined}>
        <h2 className="text-md font-semibold text-ink">
          {broken ? 'The audit trail has been altered' : ok ? 'Audit trail intact' : 'A sealed record'}
        </h2>
        <p className="mt-1 text-base text-ink-2">
          {broken ? (
            <>
              Entry <span className="font-semibold text-ink">#{check.first_broken_id}</span>, or one before it, was changed or removed outside the system. Report this to the Head of Accounts and the auditor.
            </>
          ) : ok ? (
            <>
              All <span className="font-semibold text-ink">{check.entries_checked.toLocaleString()}</span> entries match their seals. Checked at{' '}
              {check.at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}.
            </>
          ) : (
            <>
              Each entry carries a seal made from the one before it, so a change anywhere breaks the chain.
              {total !== undefined && (
                <>
                  {' '}
                  <span className="font-semibold text-ink">{total.toLocaleString()}</span> entries recorded.
                </>
              )}
            </>
          )}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="hidden items-center gap-1 text-ink-3 lg:flex" aria-hidden>
          {[0, 1, 2].map((i) => (
            <Fragment key={i}>
              {i > 0 && <Link2 className="size-3.5" strokeWidth={1.75} />}
              <span className={cx('size-2.5 rounded-sm', broken && i === 2 ? 'bg-danger' : 'bg-accent/60')} />
            </Fragment>
          ))}
        </span>
        <Button size="lg" variant={check ? 'secondary' : 'primary'} loading={checking} onClick={onCheck} icon={<ShieldCheck className="size-[18px]" strokeWidth={1.75} aria-hidden />}>
          {check ? 'Check again' : 'Check integrity'}
        </Button>
      </div>
    </section>
  )
}

function Details({ entry: e }: { entry: Entry }) {
  const rows = Object.entries(e.details ?? {}).filter(([k]) => k !== 'demo')
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <dl className="grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-[11rem_1fr]">
        {rows.map(([k, v]) => (
          <Fragment key={k}>
            <dt className="text-ink-3">{k.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())}</dt>
            <dd className="min-w-0 break-words text-ink">
              <Detail value={v} />
            </dd>
          </Fragment>
        ))}
        {e.ip_address && (
          <>
            <dt className="text-ink-3">IP address</dt>
            <dd className="font-mono text-ink">{e.ip_address}</dd>
          </>
        )}
        <dt className="text-ink-3">Recorded</dt>
        <dd className="text-ink tabular">
          {dateText(e.occurred_at)}, {utc(e.occurred_at).toLocaleTimeString('en-GB', { timeZone: TZ })}
        </dd>
      </dl>
      {rows.length === 0 && !e.ip_address && <Banner tone="info">No further details were recorded for this entry.</Banner>}
    </div>
  )
}

function Detail({ value: v }: { value: unknown }) {
  if (v && typeof v === 'object' && !Array.isArray(v) && 'from' in v && 'to' in v) {
    const c = v as { from: unknown; to: unknown }
    return (
      <span className="inline-flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-danger-soft px-1.5 py-0.5 text-danger line-through decoration-danger/40">{plain(c.from)}</span>
        <ArrowRight className="size-3.5 text-ink-3" aria-label="changed to" />
        <span className="rounded-md bg-accent-soft px-1.5 py-0.5 text-accent">{plain(c.to)}</span>
      </span>
    )
  }
  return <>{plain(v)}</>
}

function plain(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'boolean') return v ? 'Yes' : 'No'
  if (Array.isArray(v)) return v.map(plain).join(', ')
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}
