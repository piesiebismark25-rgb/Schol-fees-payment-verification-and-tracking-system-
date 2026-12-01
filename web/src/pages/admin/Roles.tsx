import {
  BarChart3,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  Calculator,
  Check,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Landmark,
  Plug,
  Receipt,
  ScrollText,
  SearchCheck,
  Settings2,
  ShieldCheck,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Fragment, useMemo, useState } from 'react'
import { Banner } from '../../components/ui/Banner'
import { Button } from '../../components/ui/Button'
import { Select } from '../../components/ui/Select'
import { TableSearch } from '../../components/ui/DataTable'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'
import { CardSkeleton, Skeleton } from '../../components/ui/Skeleton'
import { tagTones, type TagTone } from '../../components/ui/Tag'
import { cx } from '../../lib/cx'
import { useApi } from '../../lib/useApi'

interface Role {
  slug: string
  name: string
  description: string
  is_staff: boolean
  active_users: number
  permissions: string[]
}
interface Permission {
  slug: string
  module: string
  description: string
}

const MODULES: Record<string, { label: string; icon: LucideIcon }> = {
  dashboard: { label: 'Dashboard', icon: LayoutDashboard },
  users: { label: 'Users and roles', icon: Users },
  settings: { label: 'Settings', icon: Settings2 },
  audit: { label: 'Audit trail', icon: ScrollText },
  academic: { label: 'Academic setup', icon: BookOpen },
  students: { label: 'Students', icon: GraduationCap },
  fees: { label: 'Fee structures', icon: FileText },
  billing: { label: 'Billing', icon: Receipt },
  payments: { label: 'Payments and receipts', icon: Wallet },
  reconciliation: { label: 'Bank reconciliation', icon: Landmark },
  reports: { label: 'Reports', icon: BarChart3 },
  notifications: { label: 'Notices', icon: Bell },
  integrations: { label: 'Integrations', icon: Plug },
  portal: { label: 'Student portal', icon: GraduationCap },
}

/** Same colours as the role tags on Staff accounts, with an icon that says what the role is for. */
const ROLE_LOOK: Record<string, { icon: LucideIcon; tone: TagTone; short: string; bar: string }> = {
  super_admin: { icon: ShieldCheck, tone: 'green', short: 'Super admin', bar: 'bg-accent' },
  head_of_accounts: { icon: BriefcaseBusiness, tone: 'blue', short: 'Head of Accounts', bar: 'bg-blue' },
  accounts_officer: { icon: Calculator, tone: 'orange', short: 'Accounts Officer', bar: 'bg-orange' },
  bank_officer: { icon: Landmark, tone: 'amber', short: 'Bank Officer', bar: 'bg-amber' },
  auditor: { icon: SearchCheck, tone: 'neutral', short: 'Auditor', bar: 'bg-ink-3' },
  student: { icon: GraduationCap, tone: 'neutral', short: 'Student', bar: 'bg-ink-3' },
}
const look = (slug: string) => ROLE_LOOK[slug] ?? { icon: ShieldCheck, tone: 'neutral' as TagTone, short: slug, bar: 'bg-ink-3' }

export function Roles() {
  const { data, error, reload } = useApi<{ roles: Role[]; permissions: Permission[] }>('/roles')
  const [focus, setFocus] = useState<string | null>(null)
  const [q, setQ] = useState('')

  const modules = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const out: Array<[string, Permission[]]> = []
    for (const p of data?.permissions ?? []) {
      const label = MODULES[p.module]?.label ?? p.module
      if (needle && !`${p.description} ${label}`.toLowerCase().includes(needle)) continue
      const last = out[out.length - 1]
      if (last && last[0] === p.module) last[1].push(p)
      else out.push([p.module, [p]])
    }
    return out
  }, [data, q])

  const total = data?.permissions.length ?? 0
  const focused = data?.roles.find((r) => r.slug === focus)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Roles" description="Each person has one role. The server checks the role’s permissions on every action, whatever the screen shows." />

      {error && (
        <Banner tone="danger" action={<Button size="sm" onClick={reload}>Try again</Button>}>
          Roles could not load. {error}
        </Banner>
      )}

      {/* Role cards: choose one to focus the table on it */}
      {!data && !error ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden>
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 shadow-card">
              <Skeleton className="size-10 rounded-[10px]" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-1.5 w-full" />
            </div>
          ))}
        </div>
      ) : (
        data && (
          <section aria-label="Roles" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.roles.map((r) => {
              const l = look(r.slug)
              const on = focus === r.slug
              const share = total ? r.permissions.length / total : 0
              return (
                <button
                  key={r.slug}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFocus(on ? null : r.slug)}
                  className={cx(
                    'flex flex-col rounded-2xl border bg-surface p-5 text-left shadow-card transition-[border-color,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                    on ? 'border-accent shadow-[0_0_0_1px_var(--color-accent)]' : 'border-line hover:border-line-strong',
                  )}
                >
                  <span className="flex w-full items-start justify-between gap-3">
                    <span className={cx('flex size-10 shrink-0 items-center justify-center rounded-[10px]', tagTones[l.tone].chip)}>
                      <l.icon className="size-5" strokeWidth={1.75} aria-hidden />
                    </span>
                    <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-ink-2 tabular">
                      {r.is_staff ? `${r.active_users} active` : 'Every student'}
                    </span>
                  </span>
                  <span className="mt-4 text-md font-semibold text-ink">{r.name}</span>
                  <span className="mt-1 text-sm text-ink-2">{r.description}</span>
                  <span className="mt-auto flex w-full items-center gap-3 pt-4">
                    <span className="block h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                      <span className={cx('block h-full rounded-full', l.bar)} style={{ width: `${Math.round(share * 100)}%` }} />
                    </span>
                    <span className="shrink-0 text-sm text-ink-3 tabular">
                      {r.permissions.length} of {total} permissions
                    </span>
                  </span>
                </button>
              )
            })}
          </section>
        )
      )}

      {/* Permission matrix */}
      {!data && !error && <CardSkeleton lines={8} />}
      {data && (
        <section aria-labelledby="matrix-title" className="rounded-2xl border border-line bg-surface shadow-card">
          <header className="flex flex-col gap-4 border-b border-line p-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <h2 id="matrix-title" className="text-md font-semibold text-ink">
                What each role can do
              </h2>
              <p className="mt-0.5 text-sm text-ink-3">
                {focused ? (
                  <>
                    Showing <span className="font-semibold text-ink">{focused.name}</span>. Permissions it does not have are faded.
                  </>
                ) : (
                  'Choose a role above to focus on it.'
                )}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:w-[26rem]">
              <TableSearch value={q} onChange={setQ} placeholder="Search permissions" label="Search permissions" />
              {focused && (
                <Button size="md" onClick={() => setFocus(null)} icon={<X className="size-4" strokeWidth={1.75} aria-hidden />}>
                  Show all
                </Button>
              )}
            </div>
          </header>

          {modules.length === 0 ? (
            <EmptyState icon={ShieldCheck} title="No permissions match">
              Try another word, for example “payments” or “reports”.
            </EmptyState>
          ) : (
            <>
            <MobileList roles={data.roles} modules={modules} focus={focus ?? data.roles[0]?.slug} onFocus={setFocus} />
            <div className="relative hidden overflow-x-auto md:block">
              <table className="w-full min-w-[60rem] border-collapse text-base">
                <caption className="sr-only">Permissions by role</caption>
                <thead>
                  <tr className="border-b border-line bg-surface-2">
                    <th scope="col" className="sticky left-0 z-[2] w-[34%] bg-surface-2 px-6 py-3 text-left text-xs font-semibold tracking-wide text-ink-2 uppercase">
                      Permission
                    </th>
                    {data.roles.map((r) => {
                      const l = look(r.slug)
                      const on = focus === r.slug
                      return (
                        <th key={r.slug} scope="col" className={cx('px-2 py-3 text-center align-bottom', on && 'bg-accent-soft')}>
                          <button
                            type="button"
                            onClick={() => setFocus(on ? null : r.slug)}
                            className="mx-auto flex flex-col items-center gap-1.5 rounded-lg px-1 py-0.5 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
                            aria-pressed={on}
                          >
                            <span className={cx('flex size-7 items-center justify-center rounded-lg', tagTones[l.tone].chip)}>
                              <l.icon className="size-4" strokeWidth={1.75} aria-hidden />
                            </span>
                            <span className={cx('text-xs leading-tight font-semibold', on ? 'text-ink' : 'text-ink-2')}>{l.short}</span>
                          </button>
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {modules.map(([module, perms]) => {
                    const m = MODULES[module] ?? { label: module, icon: ShieldCheck }
                    return (
                      <Fragment key={module}>
                        <tr>
                          <th colSpan={data.roles.length + 1} scope="colgroup" className="border-b border-line bg-surface-2/50 px-6 pt-4 pb-2 text-left">
                            <span className="sticky left-6 inline-flex items-center gap-2 text-sm font-semibold text-ink">
                              <m.icon className="size-4 text-ink-3" strokeWidth={1.75} aria-hidden />
                              {m.label}
                            </span>
                          </th>
                        </tr>
                        {perms.map((p) => {
                          const dim = focused !== undefined && !focused.permissions.includes(p.slug)
                          return (
                            <tr key={p.slug} className={cx('group border-b border-line transition-opacity last:border-0', dim && 'opacity-40')}>
                              <th scope="row" className="sticky left-0 z-[1] bg-surface px-6 py-3 text-left font-normal text-ink group-hover:bg-surface-2">
                                {p.description}
                              </th>
                              {data.roles.map((r) => {
                                const has = r.permissions.includes(p.slug)
                                return (
                                  <td key={r.slug} className={cx('px-2 text-center group-hover:bg-surface-2', focus === r.slug && 'bg-accent-soft/50 group-hover:bg-accent-soft')}>
                                    {has ? (
                                      <span className="mx-auto flex size-6 items-center justify-center rounded-full bg-accent-soft text-accent" role="img" aria-label="Allowed">
                                        <Check className="size-3.5" strokeWidth={2.5} />
                                      </span>
                                    ) : (
                                      <span className="mx-auto block h-0.5 w-3 rounded-full bg-line-strong" role="img" aria-label="Not allowed" />
                                    )}
                                  </td>
                                )
                              })}
                            </tr>
                          )
                        })}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}
        </section>
      )}

      {data && <Banner tone="info">Roles are fixed. Changing what a role may do is a controlled change made by the system developer and recorded in the database migrations.</Banner>}
    </div>
  )
}

/** Phones: one role at a time, as a list, instead of a wide table. */
function MobileList({ roles, modules, focus, onFocus }: { roles: Role[]; modules: Array<[string, Permission[]]>; focus: string; onFocus: (slug: string) => void }) {
  const role = roles.find((r) => r.slug === focus) ?? roles[0]
  if (!role) return null
  return (
    <div className="md:hidden">
      <div className="border-b border-line p-5">
        <Select label="Role" value={role.slug} onChange={(e) => onFocus(e.target.value)} options={roles.map((r) => ({ value: r.slug, label: r.name }))} />
      </div>
      {modules.map(([module, perms]) => {
        const m = MODULES[module] ?? { label: module, icon: ShieldCheck }
        return (
          <div key={module}>
            <p className="flex items-center gap-2 border-b border-line bg-surface-2/50 px-5 pt-4 pb-2 text-sm font-semibold text-ink">
              <m.icon className="size-4 text-ink-3" strokeWidth={1.75} aria-hidden />
              {m.label}
            </p>
            <ul>
              {perms.map((p) => {
                const has = role.permissions.includes(p.slug)
                return (
                  <li key={p.slug} className={cx('flex items-center gap-3 border-b border-line px-5 py-3 last:border-0', !has && 'text-ink-3')}>
                    {has ? (
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                        <Check className="size-3.5" strokeWidth={2.5} aria-hidden />
                      </span>
                    ) : (
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-3">
                        <X className="size-3.5" strokeWidth={2} aria-hidden />
                      </span>
                    )}
                    <span className={cx('text-base', has ? 'text-ink' : 'text-ink-3')}>
                      {p.description}
                      <span className="sr-only">{has ? ' (allowed)' : ' (not allowed)'}</span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
