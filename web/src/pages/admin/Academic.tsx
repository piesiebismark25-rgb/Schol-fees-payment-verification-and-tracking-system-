import { Plus } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useAuth } from '../../auth/AuthProvider'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { TextField } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/PageHeader'
import { Select } from '../../components/ui/Select'
import { SidePanel } from '../../components/ui/SidePanel'
import { EmptyState, Table } from '../../components/ui/Table'
import { useToast } from '../../components/ui/Toast'
import { ApiError, api, type FieldErrors } from '../../lib/api'
import { cx } from '../../lib/cx'
import { useApi } from '../../lib/useApi'

interface Department { id: number; code: string; name: string; description: string; is_active: boolean; programme_count: number }
interface Programme { id: number; department_id: number; department_name: string; code: string; name: string; award: string; duration_years: number; is_active: boolean }
interface Level { id: number; code: number; name: string; is_active: boolean }
interface Semester { id: number; sequence: number; name: string; starts_on: string; ends_on: string; is_current: boolean }
interface AcademicYear { id: number; name: string; starts_on: string; ends_on: string; status: 'planned' | 'open' | 'closed'; is_current: boolean; semesters: Semester[] }
interface Overview { departments: Department[]; programmes: Programme[]; levels: Level[]; academic_years: AcademicYear[] }

type Tab = 'calendar' | 'programmes' | 'departments' | 'levels'
type Editing =
  | { kind: 'department'; row?: Department }
  | { kind: 'programme'; row?: Programme }
  | { kind: 'level'; row?: Level }
  | { kind: 'year'; row?: AcademicYear }
  | { kind: 'semester'; row?: Semester; yearId: number }

const AWARDS = [
  { value: 'diploma', label: 'Diploma' },
  { value: 'certificate', label: 'Certificate' },
  { value: 'degree', label: 'Degree' },
  { value: 'other', label: 'Other' },
]

const dateLabel = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export function Academic() {
  const { can } = useAuth()
  const canManage = can('academic.manage')
  const toast = useToast()
  const { data, error, loading, reload } = useApi<Overview>('/academic')
  const [tab, setTab] = useState<Tab>('calendar')
  const [editing, setEditing] = useState<Editing | null>(null)
  const [makeCurrent, setMakeCurrent] = useState<{ semester: Semester; year: AcademicYear } | null>(null)
  const [busy, setBusy] = useState(false)

  const current = data?.academic_years.find((y) => y.is_current)
  const currentSemester = current?.semesters.find((s) => s.is_current)

  const confirmCurrent = async () => {
    if (!makeCurrent) return
    setBusy(true)
    try {
      await api.post(`/academic/semesters/${makeCurrent.semester.id}/make-current`)
      toast(`${makeCurrent.year.name} ${makeCurrent.semester.name} is now the current period`)
      setMakeCurrent(null)
      void reload()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not change the current period.', 'danger')
    } finally {
      setBusy(false)
    }
  }

  const addAction: Record<Tab, { label: string; open: () => void }> = {
    calendar: { label: 'Add academic year', open: () => setEditing({ kind: 'year' }) },
    programmes: { label: 'Add programme', open: () => setEditing({ kind: 'programme' }) },
    departments: { label: 'Add department', open: () => setEditing({ kind: 'department' }) },
    levels: { label: 'Add level', open: () => setEditing({ kind: 'level' }) },
  }

  return (
    <>
      <PageHeader
        title="Academic setup"
        description={
          current && currentSemester ? (
            <>
              Current period: <span className="font-medium text-ink">{current.name} · {currentSemester.name}</span>. Bills and reports use it as their default.
            </>
          ) : (
            'No current period is set yet. Add the academic year and its semesters, then mark the running semester as current.'
          )
        }
        actions={
          canManage && (
            <Button variant="primary" icon={<Plus className="size-4" strokeWidth={1.75} />} onClick={addAction[tab].open}>
              {addAction[tab].label}
            </Button>
          )
        }
      />

      <div role="tablist" aria-label="Academic setup" className="mt-6 flex gap-1 overflow-x-auto border-b border-line">
        {(
          [
            ['calendar', 'Academic calendar'],
            ['programmes', 'Programmes'],
            ['departments', 'Departments'],
            ['levels', 'Levels'],
          ] as Array<[Tab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={cx(
              '-mb-px h-10 border-b-2 px-3 text-base whitespace-nowrap transition-colors',
              tab === key ? 'border-accent font-medium text-ink' : 'border-transparent text-ink-2 hover:text-ink',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <Alert tone="danger" className="mt-4">{error}</Alert>}

      <div className="mt-5">
        {tab === 'calendar' && (
          <div className="flex flex-col gap-4">
            {data && data.academic_years.length === 0 && (
              <div className="rounded-lg border border-line bg-surface px-3 py-10">
                <EmptyState title="No academic years yet" action={canManage && <Button onClick={() => setEditing({ kind: 'year' })}>Add academic year</Button>}>
                  Start with the year now running, for example 2025/2026.
                </EmptyState>
              </div>
            )}
            {data?.academic_years.map((y) => (
              <section key={y.id} className={cx('rounded-lg border bg-surface', y.is_current ? 'border-accent/40' : 'border-line')}>
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <h2 className="figure text-lg font-medium">{y.name}</h2>
                    {y.is_current && <Badge tone="accent">Current</Badge>}
                    {y.status === 'closed' && <Badge>Closed</Badge>}
                    {y.status === 'planned' && <Badge tone="warn">Planned</Badge>}
                    <span className="text-sm text-ink-3">
                      {dateLabel(y.starts_on)} – {dateLabel(y.ends_on)}
                    </span>
                  </div>
                  {canManage && (
                    <div className="flex gap-1">
                      <Button size="sm" variant="quiet" onClick={() => setEditing({ kind: 'year', row: y })}>Edit year</Button>
                      {y.status !== 'closed' && y.semesters.length < 3 && (
                        <Button size="sm" onClick={() => setEditing({ kind: 'semester', yearId: y.id })}>Add semester</Button>
                      )}
                    </div>
                  )}
                </header>
                {y.semesters.length === 0 ? (
                  <p className="px-4 py-4 text-sm text-ink-3">No semesters yet.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {y.semesters.map((s) => (
                      <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="font-medium">{s.name}</span>
                          {s.is_current && <Badge tone="accent">Current</Badge>}
                          <span className="text-sm text-ink-3">{dateLabel(s.starts_on)} – {dateLabel(s.ends_on)}</span>
                        </div>
                        {canManage && (
                          <div className="flex gap-1">
                            {!s.is_current && y.status !== 'closed' && (
                              <Button size="sm" variant="quiet" onClick={() => setMakeCurrent({ semester: s, year: y })}>Make current</Button>
                            )}
                            <Button size="sm" variant="quiet" onClick={() => setEditing({ kind: 'semester', row: s, yearId: y.id })}>Edit</Button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        )}

        {tab === 'programmes' && (
          <Table<Programme>
            caption="Programmes"
            loading={loading}
            rows={data?.programmes ?? []}
            rowKey={(p) => p.id}
            empty={<EmptyState title="No programmes yet">{data?.departments.length ? 'Add the programmes the college runs.' : 'Add a department first; every programme belongs to one.'}</EmptyState>}
            columns={[
              { key: 'code', header: 'Code', cell: (p) => <span className="font-medium tabular">{p.code}</span> },
              { key: 'name', header: 'Programme', cell: (p) => p.name },
              { key: 'dept', header: 'Department', cell: (p) => <span className="text-ink-2">{p.department_name}</span>, hideOnMobile: true },
              { key: 'award', header: 'Award', cell: (p) => `${AWARDS.find((a) => a.value === p.award)?.label} · ${p.duration_years} yr`, hideOnMobile: true },
              { key: 'status', header: 'Status', cell: (p) => (p.is_active ? <Badge tone="success">Active</Badge> : <Badge>Inactive</Badge>) },
              { key: 'edit', header: <span className="sr-only">Actions</span>, align: 'right', cell: (p) => canManage && <Button size="sm" variant="quiet" onClick={() => setEditing({ kind: 'programme', row: p })}>Edit</Button> },
            ]}
          />
        )}

        {tab === 'departments' && (
          <Table<Department>
            caption="Departments"
            loading={loading}
            rows={data?.departments ?? []}
            rowKey={(d) => d.id}
            empty={<EmptyState title="No departments yet">Add the college's departments, for example Nursing and Midwifery.</EmptyState>}
            columns={[
              { key: 'code', header: 'Code', cell: (d) => <span className="font-medium tabular">{d.code}</span> },
              { key: 'name', header: 'Department', cell: (d) => d.name },
              { key: 'n', header: 'Programmes', align: 'right', cell: (d) => d.programme_count, hideOnMobile: true },
              { key: 'status', header: 'Status', cell: (d) => (d.is_active ? <Badge tone="success">Active</Badge> : <Badge>Inactive</Badge>) },
              { key: 'edit', header: <span className="sr-only">Actions</span>, align: 'right', cell: (d) => canManage && <Button size="sm" variant="quiet" onClick={() => setEditing({ kind: 'department', row: d })}>Edit</Button> },
            ]}
          />
        )}

        {tab === 'levels' && (
          <Table<Level>
            caption="Levels"
            loading={loading}
            rows={data?.levels ?? []}
            rowKey={(l) => l.id}
            empty={<EmptyState title="No levels yet" />}
            columns={[
              { key: 'code', header: 'Level', cell: (l) => <span className="figure font-medium">{l.code}</span> },
              { key: 'name', header: 'Name', cell: (l) => l.name },
              { key: 'status', header: 'Status', cell: (l) => (l.is_active ? <Badge tone="success">Active</Badge> : <Badge>Inactive</Badge>) },
              { key: 'edit', header: <span className="sr-only">Actions</span>, align: 'right', cell: (l) => canManage && <Button size="sm" variant="quiet" onClick={() => setEditing({ kind: 'level', row: l })}>Edit</Button> },
            ]}
          />
        )}
      </div>

      {editing && data && (
        <EditPanel
          editing={editing}
          data={data}
          onClose={() => setEditing(null)}
          onSaved={(msg) => {
            setEditing(null)
            toast(msg)
            void reload()
          }}
        />
      )}

      <ConfirmDialog
        open={makeCurrent !== null}
        busy={busy}
        title="Change the current period?"
        confirmLabel="Make current"
        onCancel={() => setMakeCurrent(null)}
        onConfirm={confirmCurrent}
      >
        {makeCurrent && (
          <>
            <span className="font-medium text-ink">{makeCurrent.year.name} · {makeCurrent.semester.name}</span> becomes the default period for new bills and reports. Existing bills keep their own period.
          </>
        )}
      </ConfirmDialog>
    </>
  )
}

/** One side panel that edits whichever record type is selected. */
function EditPanel({ editing, data, onClose, onSaved }: { editing: Editing; data: Overview; onClose: () => void; onSaved: (message: string) => void }) {
  const initial = (): Record<string, string | boolean> => {
    switch (editing.kind) {
      case 'department':
        return { code: editing.row?.code ?? '', name: editing.row?.name ?? '', description: editing.row?.description ?? '', is_active: editing.row?.is_active ?? true }
      case 'programme':
        return {
          department_id: String(editing.row?.department_id ?? data.departments.find((d) => d.is_active)?.id ?? ''),
          code: editing.row?.code ?? '',
          name: editing.row?.name ?? '',
          award: editing.row?.award ?? 'diploma',
          duration_years: String(editing.row?.duration_years ?? 3),
          is_active: editing.row?.is_active ?? true,
        }
      case 'level':
        return { code: String(editing.row?.code ?? ''), name: editing.row?.name ?? '', is_active: editing.row?.is_active ?? true }
      case 'year':
        return { name: editing.row?.name ?? '', starts_on: editing.row?.starts_on ?? '', ends_on: editing.row?.ends_on ?? '', status: editing.row?.status ?? 'planned' }
      case 'semester': {
        const year = data.academic_years.find((y) => y.id === editing.yearId)
        const next = (year?.semesters.length ?? 0) + 1
        return {
          sequence: String(editing.row?.sequence ?? next),
          name: editing.row?.name ?? (next === 1 ? 'First Semester' : next === 2 ? 'Second Semester' : 'Third Semester'),
          starts_on: editing.row?.starts_on ?? '',
          ends_on: editing.row?.ends_on ?? '',
        }
      }
    }
  }

  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const set = (key: string) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value })
  const isNew = !editing.row

  const meta: Record<Editing['kind'], { title: string; path: string; noun: string }> = {
    department: { title: 'department', path: '/academic/departments', noun: 'Department' },
    programme: { title: 'programme', path: '/academic/programmes', noun: 'Programme' },
    level: { title: 'level', path: '/academic/levels', noun: 'Level' },
    year: { title: 'academic year', path: '/academic/years', noun: 'Academic year' },
    semester: { title: 'semester', path: '/academic/semesters', noun: 'Semester' },
  }
  const m = meta[editing.kind]

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    setError(null)
    const body: Record<string, unknown> = { ...form }
    if (editing.kind === 'semester') body.academic_year_id = editing.yearId
    try {
      if (isNew) await api.post(m.path, body)
      else await api.put(`${m.path}/${editing.row!.id}`, body)
      onSaved(`${m.noun} ${isNew ? 'added' : 'saved'}`)
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors)
        if (Object.keys(err.fieldErrors).length === 0) setError(err.message)
      } else setError('Could not save.')
    } finally {
      setSaving(false)
    }
  }

  const activeToggle: ReactNode = 'is_active' in form && (
    <label className="flex items-start gap-2.5 text-base">
      <input type="checkbox" className="mt-1 size-4 accent-accent" checked={form.is_active as boolean} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
      <span>
        Active
        <span className="block text-sm text-ink-3">Inactive records stay on old bills but cannot be chosen for new ones.</span>
      </span>
    </label>
  )

  return (
    <SidePanel
      open
      title={`${isNew ? 'Add' : 'Edit'} ${m.title}`}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="academic-form" loading={saving}>{isNew ? `Add ${m.title}` : 'Save changes'}</Button>
        </>
      }
    >
      <form id="academic-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
        {error && <Alert tone="danger">{error}</Alert>}

        {editing.kind === 'department' && (
          <>
            <TextField label="Code" value={form.code as string} onChange={set('code')} error={errors.code} hint="Short and unique, e.g. NUR" />
            <TextField label="Name" value={form.name as string} onChange={set('name')} error={errors.name} />
            <TextField label="Description" value={form.description as string} onChange={set('description')} error={errors.description} hint="Optional" />
          </>
        )}

        {editing.kind === 'programme' && (
          <>
            <Select
              label="Department"
              value={form.department_id as string}
              onChange={set('department_id')}
              error={errors.department_id}
              placeholder="Choose a department"
              options={data.departments.filter((d) => d.is_active || String(d.id) === form.department_id).map((d) => ({ value: String(d.id), label: d.name }))}
            />
            <TextField label="Code" value={form.code as string} onChange={set('code')} error={errors.code} hint="e.g. RGN, RM" />
            <TextField label="Programme name" value={form.name as string} onChange={set('name')} error={errors.name} />
            <div className="grid grid-cols-2 gap-3">
              <Select label="Award" value={form.award as string} onChange={set('award')} options={AWARDS} error={errors.award} />
              <TextField label="Duration (years)" type="number" min={1} max={6} value={form.duration_years as string} onChange={set('duration_years')} error={errors.duration_years} />
            </div>
          </>
        )}

        {editing.kind === 'level' && (
          <>
            <TextField label="Level" type="number" step={100} min={100} value={form.code as string} onChange={set('code')} error={errors.code} hint="100, 200, 300…" />
            <TextField label="Name" value={form.name as string} onChange={set('name')} error={errors.name} hint="Optional. Defaults to “Level 400”." />
          </>
        )}

        {editing.kind === 'year' && (
          <>
            <TextField label="Academic year" placeholder="2025/2026" value={form.name as string} onChange={set('name')} error={errors.name} />
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Starts" type="date" value={form.starts_on as string} onChange={set('starts_on')} error={errors.starts_on} />
              <TextField label="Ends" type="date" value={form.ends_on as string} onChange={set('ends_on')} error={errors.ends_on} />
            </div>
            <Select
              label="Status"
              value={form.status as string}
              onChange={set('status')}
              error={errors.status}
              options={[
                { value: 'planned', label: 'Planned' },
                { value: 'open', label: 'Open' },
                { value: 'closed', label: 'Closed' },
              ]}
              hint="Closed years keep their records but cannot be made current."
            />
          </>
        )}

        {editing.kind === 'semester' && (
          <>
            <TextField label="Name" value={form.name as string} onChange={set('name')} error={errors.name} />
            <Select
              label="Order in the year"
              value={form.sequence as string}
              onChange={set('sequence')}
              error={errors.sequence}
              options={[{ value: '1', label: '1st' }, { value: '2', label: '2nd' }, { value: '3', label: '3rd' }]}
            />
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Starts" type="date" value={form.starts_on as string} onChange={set('starts_on')} error={errors.starts_on} />
              <TextField label="Ends" type="date" value={form.ends_on as string} onChange={set('ends_on')} error={errors.ends_on} />
            </div>
          </>
        )}

        {activeToggle}
      </form>
    </SidePanel>
  )
}
