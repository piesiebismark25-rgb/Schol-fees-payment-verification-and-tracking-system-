import { Check, Clock, Eye, KeyRound, Link2, MailCheck, Pencil, Power, UserPlus, UserRoundPen, Users as UsersIcon } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../../auth/AuthProvider'
import { Alert } from '../../components/ui/Alert'
import { Avatar } from '../../components/ui/Avatar'
import { Banner } from '../../components/ui/Banner'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { CopyField } from '../../components/ui/CopyField'
import { DataTable, TableSearch, type PageMeta } from '../../components/ui/DataTable'
import { EmptyState } from '../../components/ui/EmptyState'
import { TextField } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/PageHeader'
import { RowMenu, type RowMenuItem } from '../../components/ui/RowMenu'
import { Segmented } from '../../components/ui/Segmented'
import { Select } from '../../components/ui/Select'
import { PanelSection, SidePanel } from '../../components/ui/SidePanel'
import { Skeleton } from '../../components/ui/Skeleton'
import { StatusPill } from '../../components/ui/StatusPill'
import { Tag, type TagTone } from '../../components/ui/Tag'
import { useToast } from '../../components/ui/Toast'
import { ApiError, api, type FieldErrors } from '../../lib/api'
import { cx } from '../../lib/cx'
import { formatDateTime } from '../../lib/format'
import { useApi } from '../../lib/useApi'

export interface StaffUser {
  id: number
  full_name: string
  email: string
  phone: string | null
  status: 'active' | 'inactive'
  role: { slug: string; name: string }
  must_change_password: boolean
  last_login_at: string | null
  created_at: string
}

interface ResetRequest {
  id: number
  requested_at: string
  user: { id: number; full_name: string; email: string; role_name: string }
}

/** Staff roles, in order of authority, with what each can do (wording from the roles table). */
export const STAFF_ROLES: Array<{ value: string; label: string; tone: TagTone; summary: string }> = [
  { value: 'super_admin', label: 'Super Administrator', tone: 'green', summary: 'Full administration: settings, roles and staff accounts.' },
  { value: 'head_of_accounts', label: 'Head of Accounts', tone: 'blue', summary: 'Oversees the office; approves adjustments, reversals and reconciliations.' },
  { value: 'accounts_officer', label: 'Accounts Officer', tone: 'orange', summary: 'Day-to-day billing, recording and verifying payments, receipts.' },
  { value: 'bank_officer', label: 'Bank Verification Officer', tone: 'amber', summary: 'Confirms assigned payment references only.' },
  { value: 'auditor', label: 'Auditor', tone: 'neutral', summary: 'Read-only: transactions, reports and the audit trail.' },
]
export const roleTone = (slug: string): TagTone => STAFF_ROLES.find((r) => r.value === slug)?.tone ?? 'neutral'

type StatusFilter = 'all' | 'active' | 'inactive'

/** "5 minutes ago", "Yesterday", "3 days ago", then the date. */
export function sinceText(value: string): string {
  const then = new Date(value.replace(' ', 'T') + 'Z').getTime()
  const mins = Math.round((Date.now() - then) / 60_000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  return formatDateTime(value).split(',')[0]
}

/**
 * Edit / reset link / deactivate, shared by the list and the details page so both behave the same.
 * Render `dialogs` once; call `menuItems(user)` for the row or header menu.
 */
export function useStaffActions(reload: () => void) {
  const { user: me } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [editing, setEditing] = useState<StaffUser | 'new' | null>(null)
  const [link, setLink] = useState<{ title: string; message: string; url: string } | null>(null)
  const [confirm, setConfirm] = useState<{ user: StaffUser; action: 'deactivate' | 'activate' | 'reset' } | null>(null)
  const [busy, setBusy] = useState(false)

  const runConfirm = async () => {
    if (!confirm) return
    setBusy(true)
    try {
      if (confirm.action === 'reset') {
        const res = await api.post<{ reset_link: string; message: string }>(`/users/${confirm.user.id}/reset-link`)
        setLink({ title: 'Password reset link', message: res.message, url: res.reset_link })
      } else {
        await api.post(`/users/${confirm.user.id}/status`, { status: confirm.action === 'activate' ? 'active' : 'inactive' })
        toast(confirm.action === 'activate' ? `${confirm.user.full_name} can sign in again` : `${confirm.user.full_name} deactivated`)
      }
      setConfirm(null)
      void reload()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'The change could not be saved.', 'danger')
    } finally {
      setBusy(false)
    }
  }


  const menuItems = (u: StaffUser, withView: boolean): RowMenuItem[] => [
    ...(withView ? [{ label: 'View details', icon: Eye, onSelect: () => navigate(`/admin/users/${u.id}`) }] : []),
    ...(u.status === 'active' ? [{ label: 'Issue reset link', icon: KeyRound, onSelect: () => setConfirm({ user: u, action: 'reset' }) }] : []),
    ...(u.id !== me?.id
      ? [
          u.status === 'active'
            ? { label: 'Deactivate', icon: Power, danger: true, onSelect: () => setConfirm({ user: u, action: 'deactivate' }) }
            : { label: 'Reactivate', icon: Check, onSelect: () => setConfirm({ user: u, action: 'activate' }) },
        ]
      : []),
  ]

  const dialogs = (
    <>
      <UserForm
        target={editing}
        onClose={() => setEditing(null)}
        onSaved={(res) => {
          setEditing(null)
          void reload()
          if (res.setup_link) {
            setLink({ title: 'Account created', message: res.message ?? '', url: res.setup_link })
          } else {
            toast('Changes saved')
          }
        }}
      />

      <SidePanel
        open={link !== null}
        icon={link?.title === 'Account created' ? MailCheck : Link2}
        tone="success"
        title={link?.title ?? ''}
        onClose={() => setLink(null)}
        footer={
          <Button variant="primary" size="lg" onClick={() => setLink(null)}>
            Done
          </Button>
        }
      >
        {link && (
          <div className="flex flex-col gap-6">
            {link.message && <p className="text-base text-ink">{link.message}</p>}
            <CopyField label="One-time link" value={link.url} />
            <div className="flex gap-3 rounded-xl bg-surface-2 p-4 text-sm text-ink-2">
              <Clock className="mt-0.5 size-4 shrink-0 text-ink-3" strokeWidth={1.75} aria-hidden />
              <p>This link is shown only now. If it is lost, issue a new one; the old link then stops working.</p>
            </div>
          </div>
        )}
      </SidePanel>

      <ConfirmDialog
        open={confirm !== null}
        busy={busy}
        title={
          confirm?.action === 'reset'
            ? `Issue a reset link for ${confirm.user.full_name}?`
            : confirm?.action === 'deactivate'
              ? `Deactivate ${confirm.user.full_name}?`
              : `Reactivate ${confirm?.user.full_name}?`
        }
        confirmLabel={confirm?.action === 'reset' ? 'Issue link' : confirm?.action === 'deactivate' ? 'Deactivate' : 'Reactivate'}
        tone={confirm?.action === 'deactivate' ? 'danger' : 'primary'}
        onCancel={() => setConfirm(null)}
        onConfirm={runConfirm}
      >
        {confirm?.action === 'reset' && <>Any earlier reset link for them stops working. Their current password keeps working until they use the new link.</>}
        {confirm?.action === 'deactivate' && <>They are signed out immediately and cannot sign in. Their past actions stay in the audit trail.</>}
        {confirm?.action === 'activate' && <>They will be able to sign in with their existing password.</>}
      </ConfirmDialog>
    </>
  )

  return { setEditing, setLink, menuItems, dialogs }
}

export function Users() {
  const { can, user: me } = useAuth()
  const navigate = useNavigate()
  const canManage = can('users.manage')

  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [page, setPage] = useState(1)

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(search.trim()), 250)
    return () => window.clearTimeout(t)
  }, [search])
  useEffect(() => setPage(1), [debounced, role, status])

  const query = useMemo(() => {
    const p = new URLSearchParams({ page: String(page) })
    if (debounced) p.set('search', debounced)
    if (role) p.set('role', role)
    if (status !== 'all') p.set('status', status)
    return `/users?${p}`
  }, [debounced, role, status, page])

  const { data, loading, error, reload } = useApi<{ users: StaffUser[]; meta: PageMeta; pending_reset_requests: number }>(query)

  const actions = useStaffActions(reload)
  const { setEditing, setLink } = actions
  const [showRequests, setShowRequests] = useState(false)

  const pending = data?.pending_reset_requests ?? 0
  const filtered = Boolean(debounced || role || status !== 'all')

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Staff accounts"
        description="People who can sign in to the Accounts Office system. Student accounts are opened from student records."
        actions={
          canManage && (
            <Button variant="primary" size="lg" icon={<UserPlus className="size-[18px]" strokeWidth={1.75} aria-hidden />} onClick={() => setEditing('new')}>
              Add staff member
            </Button>
          )
        }
      />

      {canManage && pending > 0 && (
        <Banner
          tone="warning"
          action={
            <Button size="sm" onClick={() => setShowRequests(true)}>
              Review requests
            </Button>
          }
        >
          <span className="font-semibold">
            {pending} password reset request{pending === 1 ? '' : 's'} waiting.
          </span>{' '}
          <span className="text-ink-2">Confirm who is asking before you issue a link.</span>
        </Banner>
      )}

      <DataTable<StaffUser>
        caption="Staff accounts"
        loading={loading}
        error={error}
        onRetry={reload}
        rows={data?.users ?? []}
        rowKey={(u) => u.id}
        onRowClick={(u) => navigate(`/admin/users/${u.id}`)}
        meta={data?.meta}
        onPage={setPage}
        toolbar={
          <>
            <TableSearch value={search} onChange={setSearch} placeholder="Search by name or email" label="Search staff" />
            <Select compact aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="All roles" options={STAFF_ROLES} className="sm:w-56" />
            <Segmented<StatusFilter>
              label="Status"
              value={status}
              onChange={setStatus}
              options={[
                { value: 'all', label: 'All' },
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Deactivated' },
              ]}
            />
          </>
        }
        empty={
          filtered ? (
            <EmptyState
              icon={UsersIcon}
              title="No staff match these filters"
              action={
                <Button
                  size="sm"
                  onClick={() => {
                    setSearch('')
                    setRole('')
                    setStatus('all')
                  }}
                >
                  Clear filters
                </Button>
              }
            >
              Try another name, or clear the filters to see everyone.
            </EmptyState>
          ) : (
            <EmptyState
              icon={UsersIcon}
              title="No staff accounts yet"
              action={
                canManage && (
                  <Button variant="primary" size="sm" onClick={() => setEditing('new')}>
                    Add staff member
                  </Button>
                )
              }
            >
              Add the Accounts Office team so they can sign in.
            </EmptyState>
          )
        }
        columns={[
          {
            key: 'name',
            header: 'Staff member',
            cell: (u) => (
              <div className="flex max-w-[12.5rem] min-w-0 items-center gap-3 py-2 sm:max-w-none">
                <Avatar name={u.full_name} muted={u.status === 'inactive'} />
                <div className="min-w-0">
                  <p className={cx('flex items-center gap-2 font-medium', u.status === 'inactive' ? 'text-ink-2' : 'text-ink')}>
                    <Link to={`/admin/users/${u.id}`} className="truncate hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                      {u.full_name}
                    </Link>
                    {u.id === me?.id && <span className="shrink-0 rounded-md bg-surface-2 px-1.5 py-0.5 text-xs font-semibold text-ink-2">You</span>}
                  </p>
                  <p className="truncate text-sm text-ink-3">{u.email}</p>
                  <div className="mt-1.5 md:hidden">
                    <StaffStatus user={u} />
                  </div>
                </div>
              </div>
            ),
          },
          { key: 'role', header: 'Role', cell: (u) => <Tag tone={roleTone(u.role.slug)}>{u.role.name}</Tag>, hideBelow: 'md' },
          {
            key: 'status',
            header: 'Status',
            hideBelow: 'md',
            cell: (u) => <StaffStatus user={u} />,
          },
          {
            key: 'last',
            header: 'Last sign-in',
            hideBelow: 'lg',
            cell: (u) =>
              u.last_login_at ? (
                <span title={formatDateTime(u.last_login_at)} className="text-ink-2">
                  {sinceText(u.last_login_at)}
                </span>
              ) : (
                <span className="text-ink-3">Never</span>
              ),
          },
          ...(canManage
            ? [
                {
                  key: 'actions',
                  header: <span className="sr-only">Actions</span>,
                  align: 'right' as const,
                  className: 'w-px whitespace-nowrap',
                  cell: (u: StaffUser) => (
                    <div className="inline-flex h-9 items-stretch overflow-hidden rounded-[10px] border border-line-strong bg-surface shadow-[0_1px_2px_rgb(16_24_40/0.05)]">
                      <button
                        type="button"
                        onClick={() => setEditing(u)}
                        aria-label={`Edit ${u.full_name}`}
                        className="flex items-center gap-2 px-3 text-sm font-medium text-ink transition-colors hover:bg-accent-soft hover:text-accent focus-visible:relative focus-visible:z-[1] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                      >
                        <Pencil className="size-4" strokeWidth={1.75} aria-hidden />
                        <span className="hidden sm:inline">Edit</span>
                      </button>
                      <RowMenu
                        label={`More actions for ${u.full_name}`}
                        triggerClassName="flex w-9 items-center justify-center border-l border-line-strong text-ink-2 transition-colors hover:bg-accent-soft hover:text-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                        items={actions.menuItems(u, true)}
                      />
                    </div>
                  ),
                },
              ]
            : []),
        ]}
      />

      {actions.dialogs}

      <ResetRequests
        open={showRequests}
        onClose={() => setShowRequests(false)}
        onIssued={(url, name) => {
          setShowRequests(false)
          setLink({ title: 'Password reset link', message: `Give this link to ${name} in person or by a trusted channel. It works once and expires in 24 hours.`, url })
          void reload()
        }}
      />

    </div>
  )
}

export function StaffStatus({ user: u }: { user: StaffUser }) {
  if (u.status === 'inactive') return <StatusPill tone="danger">Deactivated</StatusPill>
  if (!u.last_login_at) return <StatusPill tone="warning">Not signed in yet</StatusPill>
  return <StatusPill tone="success">Active</StatusPill>
}

function UserForm({
  target,
  onClose,
  onSaved,
}: {
  target: StaffUser | 'new' | null
  onClose: () => void
  onSaved: (res: { setup_link?: string; message?: string }) => void
}) {
  const isNew = target === 'new'
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', role: 'accounts_officer' })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setErrors({})
    setError(null)
    if (target && target !== 'new') {
      setForm({ full_name: target.full_name, email: target.email, phone: target.phone ?? '', role: target.role.slug })
    } else if (target === 'new') {
      setForm({ full_name: '', email: '', phone: '', role: 'accounts_officer' })
    }
  }, [target])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    setError(null)
    try {
      const body = { ...form, phone: form.phone.trim() || null }
      const res = isNew
        ? await api.post<{ setup_link: string; message: string }>('/users', body)
        : await api.put<object>(`/users/${(target as StaffUser).id}`, body)
      onSaved(res)
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors)
        if (Object.keys(err.fieldErrors).length === 0) setError(err.message)
      } else {
        setError('The account could not be saved.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <SidePanel
      open={target !== null}
      icon={isNew ? UserPlus : UserRoundPen}
      title={isNew ? 'Add staff member' : 'Edit staff member'}
      description={isNew ? 'They get a one-time link to choose their own password.' : target?.full_name}
      onClose={onClose}
      footer={
        <>
          <Button size="lg" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="lg" type="submit" form="user-form" loading={saving}>
            {isNew ? 'Create account' : 'Save changes'}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={submit} noValidate className="flex flex-col gap-5">
        {error && <Alert tone="danger">{error}</Alert>}
        <PanelSection title="Details">
          <TextField label="Full name" autoComplete="off" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} error={errors.full_name} />
          <div className="grid gap-4 min-[420px]:grid-cols-2">
            <TextField label="Email address" type="email" autoComplete="off" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} hint={<span className="[@media(max-height:760px)]:hidden">They sign in with this.</span>} />
            <TextField label="Phone (optional)" type="tel" autoComplete="off" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} error={errors.phone} />
          </div>
        </PanelSection>

        <PanelSection title="Role" description="Decides what they can see and do.">
          <div role="radiogroup" aria-label="Role" aria-invalid={!!errors.role || undefined} className="grid grid-cols-2 gap-2">
            {STAFF_ROLES.map((r) => {
              const on = form.role === r.value
              return (
                <label
                  key={r.value}
                  className={cx(
                    'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[10px] border px-3 py-2 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
                    on ? 'border-accent bg-accent-soft/60 text-ink' : 'border-line text-ink-2 hover:border-line-strong hover:text-ink',
                  )}
                >
                  <input type="radio" name="role" value={r.value} checked={on} onChange={() => setForm({ ...form, role: r.value })} className="sr-only" />
                  <span aria-hidden className={cx('flex size-4 shrink-0 items-center justify-center rounded-full border-2', on ? 'border-accent bg-accent' : 'border-line-strong bg-surface')}>
                    {on && <span className="size-1.5 rounded-full bg-white" />}
                  </span>
                  <span className="leading-tight">{r.label}</span>
                </label>
              )
            })}
          </div>
          <p className="rounded-[10px] bg-surface-2 px-3.5 py-2.5 text-sm text-ink-2 [@media(max-height:700px)]:py-2" aria-live="polite">
            <span className="font-semibold text-ink">{STAFF_ROLES.find((r) => r.value === form.role)?.label}:</span> {STAFF_ROLES.find((r) => r.value === form.role)?.summary}
          </p>
          {errors.role && <p className="text-sm text-danger">{errors.role}</p>}
        </PanelSection>
      </form>
    </SidePanel>
  )
}

function ResetRequests({ open, onClose, onIssued }: { open: boolean; onClose: () => void; onIssued: (url: string, name: string) => void }) {
  const { data, reload } = useApi<{ requests: ResetRequest[] }>(open ? '/password-reset-requests' : null)
  const toast = useToast()
  const [busyId, setBusyId] = useState<number | null>(null)

  const issue = async (r: ResetRequest) => {
    setBusyId(r.id)
    try {
      const res = await api.post<{ reset_link: string }>(`/users/${r.user.id}/reset-link`)
      onIssued(res.reset_link, r.user.full_name)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not issue the link.', 'danger')
    } finally {
      setBusyId(null)
    }
  }
  const dismiss = async (r: ResetRequest) => {
    setBusyId(r.id)
    try {
      await api.post(`/password-reset-requests/${r.id}/dismiss`)
      toast('Request dismissed')
      void reload()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <SidePanel
      open={open}
      icon={KeyRound}
      tone="amber"
      title="Password reset requests"
      description="Confirm who is asking before you issue a link, for example in person or by phone."
      onClose={onClose}
    >
      {!data ? (
        <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading requests">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-line p-4">
              <Skeleton className="size-10 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-3.5 w-1/2" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : data.requests.length === 0 ? (
        <EmptyState icon={Check} title="No requests waiting">
          When someone uses “Forgot password” on the sign-in page, their request appears here.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.requests.map((r) => (
            <li key={r.id} className="rounded-xl border border-line p-4">
              <div className="flex items-center gap-3">
                <Avatar name={r.user.full_name} />
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{r.user.full_name}</p>
                  <p className="truncate text-sm text-ink-3">
                    {r.user.role_name} · asked {sinceText(r.requested_at).replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <Button size="sm" variant="primary" loading={busyId === r.id} onClick={() => issue(r)}>
                  Issue link
                </Button>
                <Button size="sm" disabled={busyId === r.id} onClick={() => dismiss(r)}>
                  Dismiss
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </SidePanel>
  )
}
