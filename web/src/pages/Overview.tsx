import { CalendarRange, KeyRound, ScrollText, Users, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { PageHeader } from '../components/ui/PageHeader'
import { formatDateTime, greeting } from '../lib/format'

/** Shortcuts to the areas this role can open. */
const SHORTCUTS: Array<{ to: string; permission: string; icon: LucideIcon; title: string; body: string }> = [
  { to: '/admin/academic', permission: 'academic.view', icon: CalendarRange, title: 'Academic setup', body: 'Programmes, levels and the current academic period.' },
  { to: '/admin/users', permission: 'users.view', icon: Users, title: 'Staff accounts', body: 'Who can sign in, their roles and password resets.' },
  { to: '/admin/audit', permission: 'audit.view', icon: ScrollText, title: 'Audit trail', body: 'Every sign-in and change, sealed against tampering.' },
  { to: '/account/password', permission: 'dashboard.view', icon: KeyRound, title: 'Your password', body: 'Change the password you use to sign in.' },
]

/** Plain-language names for permission groups, in the order staff think about the work. */
const MODULES: Array<{ key: string; label: string }> = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'students', label: 'Students' },
  { key: 'fees', label: 'Fee structures' },
  { key: 'invoices', label: 'Billing' },
  { key: 'adjustments', label: 'Fee adjustments' },
  { key: 'payments', label: 'Payments' },
  { key: 'reversals', label: 'Reversals and refunds' },
  { key: 'receipts', label: 'Receipts' },
  { key: 'reconciliation', label: 'Bank reconciliation' },
  { key: 'reports', label: 'Reports' },
  { key: 'notifications', label: 'Notices' },
  { key: 'academic', label: 'Academic setup' },
  { key: 'users', label: 'User accounts' },
  { key: 'roles', label: 'Roles' },
  { key: 'settings', label: 'Settings' },
  { key: 'integrations', label: 'Bank and SMS integrations' },
  { key: 'audit', label: 'Audit trail' },
  { key: 'portal', label: 'My fee account' },
]

/** Actions in the order the work happens: look, prepare, act, sign off, take out. */
const VERBS: Array<[string, string]> = [
  ['self', 'view own'],
  ['view', 'view'],
  ['request', 'request'],
  ['record', 'record'],
  ['confirm_assigned', 'confirm assigned'],
  ['verify', 'verify'],
  ['manage', 'manage'],
  ['approve', 'approve'],
  ['send', 'send'],
  ['export', 'export'],
]

export function Overview() {
  const { user } = useAuth()
  if (!user) return null

  const access = MODULES.map((m) => ({
    label: m.label,
    verbs: VERBS.filter(([action]) => user.permissions.includes(`${m.key}.${action}`)).map(([, label]) => label),
  })).filter((m) => m.verbs.length > 0)

  const shortcuts = SHORTCUTS.filter((s) => user.permissions.includes(s.permission))

  return (
    <>
      <PageHeader title={`${greeting()}, ${user.full_name.split(' ')[0]}`} description={`Signed in as ${user.role.name}.`} />

      {shortcuts.length > 0 && (
        <nav aria-label="Shortcuts" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {shortcuts.map((s) => (
            <Link
              key={s.to}
              to={s.to}
              className="group flex gap-3.5 border border-line border-t-[3px] border-t-accent bg-surface p-4 transition-colors hover:border-accent hover:border-t-accent-deep"
            >
              <span className="flex size-10 shrink-0 items-center justify-center bg-accent-soft">
                <s.icon className="size-5 text-accent" strokeWidth={1.75} aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="font-display text-base font-bold text-ink group-hover:text-accent">{s.title}</p>
                <p className="mt-1 text-sm text-ink-2">{s.body}</p>
              </div>
            </Link>
          ))}
        </nav>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section aria-labelledby="account-heading">
          <h2 id="account-heading" className="rule-brand pb-2 font-display text-md font-bold text-ink">
            Your account
          </h2>
          <dl className="mt-3 divide-y divide-line border-y border-line">
            <Row label="Name" value={user.full_name} />
            <Row label="Email" value={user.email ?? '—'} />
            <Row label="Role" value={user.role.name} />
            <Row label="Last sign-in" value={formatDateTime(user.last_login_at)} />
          </dl>
        </section>

        <section aria-labelledby="access-heading">
          <h2 id="access-heading" className="rule-brand pb-2 font-display text-md font-bold text-ink">
            What your role allows
          </h2>
          <p className="mt-1 text-sm text-ink-3">Access is set by role and checked by the server on every action.</p>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {access.map((m) => (
              <li key={m.label} className="flex items-baseline justify-between gap-6 py-2.5">
                <span className="text-ink">{m.label}</span>
                <span className="text-right text-sm text-ink-2">{m.verbs.join(' · ')}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-4 py-2.5">
      <dt className="text-ink-3">{label}</dt>
      <dd className="min-w-0 truncate text-ink">{value}</dd>
    </div>
  )
}
