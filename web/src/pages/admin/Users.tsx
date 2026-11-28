import { KeyRound, Plus, Search } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/AuthProvider'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { CopyField } from '../../components/ui/CopyField'
import { TextField } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/PageHeader'
import { Select } from '../../components/ui/Select'
import { SidePanel } from '../../components/ui/SidePanel'
import { EmptyState, Pagination, Table, type PageMeta } from '../../components/ui/Table'
import { useToast } from '../../components/ui/Toast'
import { ApiError, api, type FieldErrors } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { useApi } from '../../lib/useApi'

interface StaffUser {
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

const STAFF_ROLES = [
  { value: 'super_admin', label: 'Super Administrator' },
  { value: 'head_of_accounts', label: 'Head of Accounts' },
  { value: 'accounts_officer', label: 'Accounts Officer' },
  { value: 'bank_officer', label: 'Bank Verification Officer' },
  { value: 'auditor', label: 'Auditor' },
]

export function Users() {
  const { can, user: me } = useAuth()
  const toast = useToast()
  const canManage = can('users.manage')

  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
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
    if (status) p.set('status', status)
    return `/users?${p}`
  }, [debounced, role, status, page])

  const { data, loading, error, reload } = useApi<{ users: StaffUser[]; meta: PageMeta; pending_reset_requests: number }>(query)

  const [editing, setEditing] = useState<StaffUser | 'new' | null>(null)
  const [link, setLink] = useState<{ title: string; message: string; url: string } | null>(null)
  const [confirm, setConfirm] = useState<{ user: StaffUser; action: 'deactivate' | 'activate' | 'reset' } | null>(null)
  const [busy, setBusy] = useState(false)
  const [showRequests, setShowRequests] = useState(false)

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

  const pending = data?.pending_reset_requests ?? 0

  return (
    <>
      <PageHeader
        title="Staff accounts"
        description="People who can sign in to the Accounts Office system. Student accounts are opened from student records."
        actions={
          canManage && (
            <Button variant="primary" icon={<Plus className="size-4" strokeWidth={1.75} />} onClick={() => setEditing('new')}>
              Add staff member
            </Button>
          )
        }
      />

      {canManage && pending > 0 && (
        <Alert tone="warn" className="mt-6" title={`${pending} password reset request${pending === 1 ? '' : 's'} waiting`}>
          <button type="button" className="text-accent hover:underline" onClick={() => setShowRequests(true)}>
            Review requests
          </button>
        </Alert>
      )}

      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" strokeWidth={1.5} aria-hidden />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email"
            aria-label="Search staff"
            className="h-9 w-full rounded-md border border-line-strong bg-surface pr-3 pl-9 text-base placeholder:text-ink-3 hover:border-ink-3 focus:outline-2 focus:outline-offset-2 focus:outline-accent"
          />
        </div>
        <Select compact aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="All roles" options={STAFF_ROLES} className="sm:w-52" />
        <Select
          compact
          aria-label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          placeholder="Any status"
          options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Deactivated' }]}
          className="sm:w-40"
        />
      </div>

      {error && <Alert tone="danger" className="mt-4">{error}</Alert>}

      <div className="mt-4">
        <Table<StaffUser>
          caption="Staff accounts"
          loading={loading}
          rows={data?.users ?? []}
          rowKey={(u) => u.id}
          empty={
            <EmptyState title={debounced || role || status ? 'No staff match these filters' : 'No staff accounts yet'}>
              {debounced || role || status ? 'Clear the search or filters to see everyone.' : 'Add the Accounts Office team so they can sign in.'}
            </EmptyState>
          }
          columns={[
            {
              key: 'name',
              header: 'Name',
              cell: (u) => (
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">
                    {u.full_name}
                    {u.id === me?.id && <span className="ml-1.5 text-sm font-normal text-ink-3">(you)</span>}
                  </p>
                  <p className="truncate text-sm text-ink-3">{u.email}</p>
                </div>
              ),
            },
            { key: 'role', header: 'Role', cell: (u) => u.role.name, hideOnMobile: true },
            {
              key: 'status',
              header: 'Status',
              cell: (u) =>
                u.status === 'inactive' ? (
                  <Badge tone="danger">Deactivated</Badge>
                ) : !u.last_login_at ? (
                  <Badge tone="warn">Not signed in yet</Badge>
                ) : (
                  <Badge tone="success">Active</Badge>
                ),
            },
            { key: 'last', header: 'Last sign-in', cell: (u) => <span className="text-ink-2">{formatDateTime(u.last_login_at)}</span>, hideOnMobile: true },
            {
              key: 'actions',
              header: <span className="sr-only">Actions</span>,
              align: 'right',
              cell: (u) =>
                canManage && (
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant="quiet" onClick={() => setEditing(u)}>
                      Edit
                    </Button>
                    {u.status === 'active' && (
                      <Button size="sm" variant="quiet" onClick={() => setConfirm({ user: u, action: 'reset' })} title="Issue a password reset link">
                        <KeyRound className="size-4" strokeWidth={1.5} aria-hidden />
                        <span className="sr-only md:not-sr-only">Reset</span>
                      </Button>
                    )}
                    {u.id !== me?.id && (
                      <Button size="sm" variant="quiet" onClick={() => setConfirm({ user: u, action: u.status === 'active' ? 'deactivate' : 'activate' })}>
                        {u.status === 'active' ? 'Deactivate' : 'Activate'}
                      </Button>
                    )}
                  </div>
                ),
            },
          ]}
        />
        {data && <Pagination meta={data.meta} onPage={setPage} />}
      </div>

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

      <SidePanel open={link !== null} title={link?.title ?? ''} onClose={() => setLink(null)} footer={<Button variant="primary" onClick={() => setLink(null)}>Done</Button>}>
        {link && (
          <div className="flex flex-col gap-5">
            <Alert tone="info">{link.message}</Alert>
            <CopyField label="One-time link" value={link.url} />
            <p className="text-sm text-ink-3">
              This link is shown only now. If it is lost, issue a new one; the old link stops working.
            </p>
          </div>
        )}
      </SidePanel>

      <ResetRequests open={showRequests} onClose={() => setShowRequests(false)} onIssued={(url, name) => {
        setShowRequests(false)
        setLink({ title: 'Password reset link', message: `Give this link to ${name}. It works once and expires in 24 hours.`, url })
        void reload()
      }} />

      <ConfirmDialog
        open={confirm !== null}
        busy={busy}
        title={
          confirm?.action === 'reset'
            ? 'Issue a password reset link?'
            : confirm?.action === 'deactivate'
              ? `Deactivate ${confirm.user.full_name}?`
              : `Reactivate ${confirm?.user.full_name}?`
        }
        confirmLabel={confirm?.action === 'reset' ? 'Issue link' : confirm?.action === 'deactivate' ? 'Deactivate' : 'Reactivate'}
        tone={confirm?.action === 'deactivate' ? 'danger' : 'primary'}
        onCancel={() => setConfirm(null)}
        onConfirm={runConfirm}
      >
        {confirm?.action === 'reset' && <>Any earlier reset link for {confirm.user.full_name} stops working. Their current password keeps working until they use the new link.</>}
        {confirm?.action === 'deactivate' && <>They are signed out immediately and cannot sign in. Their past actions stay in the audit trail.</>}
        {confirm?.action === 'activate' && <>They will be able to sign in with their existing password.</>}
      </ConfirmDialog>
    </>
  )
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
      title={isNew ? 'Add staff member' : 'Edit staff member'}
      description={isNew ? 'You will get a one-time link for them to choose their own password.' : undefined}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="user-form" loading={saving}>
            {isNew ? 'Create account' : 'Save changes'}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
        {error && <Alert tone="danger">{error}</Alert>}
        <TextField label="Full name" autoComplete="off" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} error={errors.full_name} />
        <TextField label="Email address" type="email" autoComplete="off" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} hint="They sign in with this address." />
        <TextField label="Phone number" type="tel" autoComplete="off" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} error={errors.phone} hint="Optional" />
        <Select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} options={STAFF_ROLES} error={errors.role} hint="Decides what they can see and do. See Roles for details." />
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
    <SidePanel open={open} title="Password reset requests" description="Confirm who is asking before you issue a link, for example in person or by phone." onClose={onClose}>
      {!data ? (
        <p className="text-ink-2">Loading…</p>
      ) : data.requests.length === 0 ? (
        <EmptyState title="No requests waiting" />
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {data.requests.map((r) => (
            <li key={r.id} className="py-3">
              <p className="font-medium">{r.user.full_name}</p>
              <p className="text-sm text-ink-3">
                {r.user.role_name} · asked {formatDateTime(r.requested_at)}
              </p>
              <div className="mt-2 flex gap-2">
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
