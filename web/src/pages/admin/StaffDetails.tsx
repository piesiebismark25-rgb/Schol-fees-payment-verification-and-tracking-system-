import { ArrowLeft, ArrowRight, CalendarPlus, Clock, KeyRound, Mail, Pencil, Phone, ScrollText, ShieldCheck, UserX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useAuth } from '../../auth/AuthProvider'
import { Avatar } from '../../components/ui/Avatar'
import { Banner } from '../../components/ui/Banner'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { RowMenu } from '../../components/ui/RowMenu'
import { Segmented } from '../../components/ui/Segmented'
import { CardSkeleton, Skeleton } from '../../components/ui/Skeleton'
import { Tag, tagTones } from '../../components/ui/Tag'
import { kindOf } from '../../lib/activity'
import { cx } from '../../lib/cx'
import { formatDateTime } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { describeAction } from './AuditTrail'
import { STAFF_ROLES, StaffStatus, roleTone, sinceText, useStaffActions, type StaffUser } from './Users'

interface Entry {
  id: number
  occurred_at: string
  actor: { id: number | null; name: string; role: string }
  action: string
  ip_address: string | null
}

type Tab = 'by' | 'to'

const TZ = 'Africa/Accra'
const utc = (s: string) => new Date(s.replace(' ', 'T') + 'Z')
const dayOf = (s: string) => utc(s).toLocaleDateString('en-CA', { timeZone: TZ })
const timeOf = (s: string) => utc(s).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' })
const longDate = (s: string) => utc(s).toLocaleDateString('en-GB', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' })

function dayHeading(d: string): string {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: TZ })
  const yesterday = new Date(Date.now() - 86_400_000).toLocaleDateString('en-CA', { timeZone: TZ })
  if (d === today) return 'Today'
  if (d === yesterday) return 'Yesterday'
  return new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' })
}

/** One staff member: who they are, what they can do, what they did and what was changed on their account. */
export function StaffDetails() {
  const { id } = useParams()
  const { can, user: me } = useAuth()
  const canManage = can('users.manage')
  const canAudit = can('audit.view')

  const person = useApi<{ user: StaffUser }>(`/users/${id}`)
  const u = person.data?.user
  const by = useApi<{ entries: Entry[] }>(canAudit && u ? `/audit-logs?actor=${encodeURIComponent(u.full_name)}&per_page=50` : null)
  const to = useApi<{ entries: Entry[] }>(canAudit && u ? `/audit-logs?entity_type=user&entity_id=${u.id}&per_page=50` : null)

  const reloadAll = () => {
    void person.reload()
    void by.reload()
    void to.reload()
  }
  const actions = useStaffActions(reloadAll)

  if (person.error && !u) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <Card>
          <EmptyState
            icon={UserX}
            title="This staff account could not be opened"
            action={
              <Button size="sm" onClick={person.reload}>
                Try again
              </Button>
            }
          >
            {person.error}
          </EmptyState>
        </Card>
      </div>
    )
  }

  if (!u) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading staff member">
        <BackLink />
        <div className="flex items-center gap-5 rounded-2xl border border-line bg-surface p-6 shadow-card">
          <Skeleton className="size-16 rounded-full" />
          <div className="flex flex-1 flex-col gap-3">
            <Skeleton className="h-6 w-64" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <CardSkeleton lines={6} />
          <CardSkeleton lines={4} />
        </div>
      </div>
    )
  }

  const role = STAFF_ROLES.find((r) => r.value === u.role.slug)
  const isMe = u.id === me?.id

  return (
    <div className="flex flex-col gap-6">
      <BackLink />

      {/* Profile */}
      <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card" aria-labelledby="staff-name">
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
          <Avatar name={u.full_name} size="lg" muted={u.status === 'inactive'} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 id="staff-name" className="font-display text-2xl leading-tight font-bold text-ink">
                {u.full_name}
              </h1>
              {isMe && <span className="rounded-md bg-surface-2 px-1.5 py-0.5 text-xs font-semibold text-ink-2">You</span>}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <Tag tone={roleTone(u.role.slug)}>{u.role.name}</Tag>
              <StaffStatus user={u} />
            </div>
          </div>
          {canManage && (
            <div className="flex shrink-0 items-center gap-2">
              <Button size="lg" onClick={() => actions.setEditing(u)} icon={<Pencil className="size-4" strokeWidth={1.75} aria-hidden />}>
                Edit details
              </Button>
              <RowMenu
                label={`More actions for ${u.full_name}`}
                items={actions.menuItems(u, false)}
                triggerClassName="flex size-11 items-center justify-center rounded-[10px] border border-line-strong bg-surface text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
              />
            </div>
          )}
        </div>

        {/* Key facts */}
        <dl className="grid grid-cols-1 gap-px border-t border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
          <Fact icon={Mail} label="Email">
            <a href={`mailto:${u.email}`} className="truncate text-accent hover:underline">
              {u.email}
            </a>
          </Fact>
          <Fact icon={Phone} label="Phone">
            {u.phone ? (
              <a href={`tel:${u.phone}`} className="text-ink hover:text-accent hover:underline">
                {u.phone}
              </a>
            ) : (
              <span className="text-ink-3">Not given</span>
            )}
          </Fact>
          <Fact icon={Clock} label="Last sign-in">
            {u.last_login_at ? <span title={formatDateTime(u.last_login_at)}>{sinceText(u.last_login_at)}</span> : <span className="text-ink-3">Never signed in</span>}
          </Fact>
          <Fact icon={CalendarPlus} label="Account opened">
            {longDate(u.created_at)}
          </Fact>
        </dl>
      </section>

      {u.status === 'inactive' && <Banner tone="danger">This account is deactivated. {u.full_name} cannot sign in until it is reactivated.</Banner>}
      {u.status === 'active' && !u.last_login_at && (
        <Banner tone="warning">
          {u.full_name} has not signed in yet. If their set-password link was lost or has expired, issue a new one from the ⋯ menu.
        </Banner>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {canAudit ? (
          <ActivityCard by={(by.data?.entries ?? []).filter((e) => e.actor.id === u.id)} to={(to.data?.entries ?? []).filter((e) => !/^auth\.(login|logout)/.test(e.action))} loading={by.loading || to.loading} name={u.full_name} />
        ) : (
          <Card title="Activity">
            <EmptyState icon={ScrollText} title="Activity is visible to auditors">
              Your role cannot view the audit trail.
            </EmptyState>
          </Card>
        )}

        <div className="flex flex-col gap-6">
          <Card title="Access" action={<CardLinkTo to="/admin/roles">All roles</CardLinkTo>}>
            <div className="flex items-start gap-3">
              <span className={cx('flex size-10 shrink-0 items-center justify-center rounded-[10px]', tagTones[roleTone(u.role.slug)].chip)}>
                <ShieldCheck className="size-5" strokeWidth={1.75} aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-ink">{u.role.name}</p>
                <p className="mt-0.5 text-sm text-ink-2">{role?.summary ?? 'Custom role.'}</p>
              </div>
            </div>
          </Card>

          <Card title="Password">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-amber-soft text-amber-ink">
                <KeyRound className="size-5" strokeWidth={1.75} aria-hidden />
              </span>
              <div className="min-w-0 text-sm text-ink-2">
                {!u.last_login_at ? (
                  <p>
                    <span className="font-semibold text-ink">Not set yet.</span> They choose it with the one-time link given when the account was opened.
                  </p>
                ) : u.must_change_password ? (
                  <p>
                    <span className="font-semibold text-ink">Change required.</span> They must choose a new password at their next sign-in.
                  </p>
                ) : (
                  <p>
                    <span className="font-semibold text-ink">Set by them.</span> Only they know it. If they forget it, issue a reset link.
                  </p>
                )}
              </div>
            </div>
          </Card>
        </div>
      </div>

      {actions.dialogs}
    </div>
  )
}

function BackLink() {
  return (
    <Link to="/admin/users" className="inline-flex w-fit items-center gap-2 text-base font-medium text-ink-2 hover:text-accent">
      <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden />
      Staff accounts
    </Link>
  )
}

function CardLinkTo({ to, children }: { to: string; children: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline">
      {children} <ArrowRight className="size-4" aria-hidden />
    </Link>
  )
}

function Fact({ icon: Icon, label, children }: { icon: typeof Mail; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-3 bg-surface px-6 py-4">
      <Icon className="size-[18px] shrink-0 text-ink-3" strokeWidth={1.75} aria-hidden />
      <div className="min-w-0">
        <dt className="text-sm text-ink-3">{label}</dt>
        <dd className="truncate text-base font-medium text-ink">{children}</dd>
      </div>
    </div>
  )
}

function ActivityCard({ by, to, loading, name }: { by: Entry[]; to: Entry[]; loading: boolean; name: string }) {
  const [tab, setTab] = useState<Tab>('by')
  const [shown, setShown] = useState(10)
  const all = tab === 'by' ? by : to
  const entries = all.slice(0, shown)
  const days = useMemo(() => {
    const out: Array<{ day: string; rows: Entry[] }> = []
    for (const e of entries) {
      const d = dayOf(e.occurred_at)
      const last = out[out.length - 1]
      if (last && last.day === d) last.rows.push(e)
      else out.push({ day: d, rows: [e] })
    }
    return out
  }, [entries])

  return (
    <Card
      title="Activity"
      description="From the audit trail, newest first"
      flush
      action={
        <Segmented<Tab>
          label="Which activity"
          value={tab}
          onChange={(t) => {
            setTab(t)
            setShown(10)
          }}
          options={[
            { value: 'by', label: `Their activity` },
            { value: 'to', label: 'Changes to account' },
          ]}
        />
      }
    >
      {loading && entries.length === 0 ? (
        <div className="flex flex-col gap-4 px-6 pb-6" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="size-9 rounded-[10px]" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-3.5 w-1/3" />
                <Skeleton className="h-3 w-1/4" />
              </div>
            </div>
          ))}
        </div>
      ) : entries.length === 0 ? (
        <EmptyState icon={ScrollText} title={tab === 'by' ? 'Nothing recorded yet' : 'No changes recorded'}>
          {tab === 'by' ? `Sign-ins and changes made by ${name} will appear here.` : 'Edits, role changes and reset links for this account will appear here.'}
        </EmptyState>
      ) : (
        <div className="border-t border-line">
          {days.map(({ day, rows }) => (
            <div key={day}>
              <p className="border-b border-line bg-surface-2/60 px-6 py-2 text-xs font-semibold tracking-wide text-ink-3 uppercase">{dayHeading(day)}</p>
              <ul>
                {rows.map((e) => {
                  const k = kindOf(e.action)
                  return (
                    <li key={e.id} className="flex items-center gap-3 border-b border-line px-6 py-3 last:border-0">
                      <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-[10px]', tagTones[k.tone].chip)}>
                        <k.icon className="size-[18px]" strokeWidth={1.75} aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-ink">{describeAction(e.action)}</p>
                        <p className="truncate text-sm text-ink-3">
                          {tab === 'to' ? `By ${e.actor.name}` : e.ip_address ? `From ${e.ip_address}` : 'Recorded'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="hidden sm:inline-flex">
                          <Tag tone={k.tone}>{k.label}</Tag>
                        </span>
                        <span className="w-12 text-right text-sm text-ink-2 tabular">{timeOf(e.occurred_at)}</span>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-3.5">
            {all.length > shown ? (
              <Button size="sm" onClick={() => setShown(shown + 10)}>
                Show more ({all.length - shown})
              </Button>
            ) : (
              <span className="text-sm text-ink-3">
                {all.length} {all.length === 1 ? 'entry' : 'entries'}
              </span>
            )}
            <Link to="/admin/audit" className="inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline">
              Open the full audit trail <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      )}
    </Card>
  )
}
