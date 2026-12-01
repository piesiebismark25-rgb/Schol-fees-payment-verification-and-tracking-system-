import { BookOpen, Building2, CalendarDays, CalendarPlus, CalendarRange, Layers, Pencil, Plus, type LucideIcon } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/AuthProvider'
import { Alert } from '../../components/ui/Alert'
import { Banner } from '../../components/ui/Banner'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { DataTable, TableSearch } from '../../components/ui/DataTable'
import { EmptyState } from '../../components/ui/EmptyState'
import { TextField } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/PageHeader'
import { Select } from '../../components/ui/Select'
import { PanelSection, SidePanel } from '../../components/ui/SidePanel'
import { CardSkeleton, Skeleton } from '../../components/ui/Skeleton'
import { StatusPill } from '../../components/ui/StatusPill'
import { Switch } from '../../components/ui/Switch'
import { Tag, type TagTone } from '../../components/ui/Tag'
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

const AWARDS: Array<{ value: string; label: string; tone: TagTone }> = [
  { value: 'diploma', label: 'Diploma', tone: 'blue' },
  { value: 'certificate', label: 'Certificate', tone: 'amber' },
  { value: 'degree', label: 'Degree', tone: 'green' },
  { value: 'other', label: 'Other', tone: 'neutral' },
]

const DAY = 86_400_000
const toDate = (d: string) => new Date(d + 'T00:00:00Z')
const dateLabel = (d: string) => toDate(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const todayUtc = () => toDate(new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Accra' })).getTime()

/** Where today falls in a date range: before, inside (with progress and days left) or after. */
function span(starts: string, ends: string) {
  const a = toDate(starts).getTime()
  const b = toDate(ends).getTime() + DAY
  const now = todayUtc()
  const weeks = Math.round((b - a) / (7 * DAY))
  if (now < a) return { phase: 'upcoming' as const, weeks, progress: 0, left: Math.round((a - now) / DAY) }
  if (now >= b) return { phase: 'finished' as const, weeks, progress: 1, left: 0 }
  return { phase: 'running' as const, weeks, progress: (now - a) / (b - a), left: Math.round((b - now) / DAY) }
}

const TABS: Array<{ key: Tab; label: string; short?: string; icon: LucideIcon; chip: string }> = [
  { key: 'calendar', label: 'Academic calendar', short: 'Calendar', icon: CalendarDays, chip: 'bg-accent-soft text-accent' },
  { key: 'programmes', label: 'Programmes', icon: BookOpen, chip: 'bg-orange-soft text-orange-ink' },
  { key: 'departments', label: 'Departments', icon: Building2, chip: 'bg-blue-soft text-blue-ink' },
  { key: 'levels', label: 'Levels', icon: Layers, chip: 'bg-amber-soft text-amber-ink' },
]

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

  const addAction: Record<Tab, { label: string; icon: LucideIcon; open: () => void }> = {
    calendar: { label: 'Add academic year', icon: CalendarPlus, open: () => setEditing({ kind: 'year' }) },
    programmes: { label: 'Add programme', icon: Plus, open: () => setEditing({ kind: 'programme' }) },
    departments: { label: 'Add department', icon: Plus, open: () => setEditing({ kind: 'department' }) },
    levels: { label: 'Add level', icon: Plus, open: () => setEditing({ kind: 'level' }) },
  }
  const AddIcon = addAction[tab].icon

  const summary: Record<Tab, { value: string; sub: string }> = {
    calendar: current && currentSemester ? { value: currentSemester.name, sub: `${current.name} · current period` } : { value: 'Not set', sub: 'Mark the running semester as current' },
    programmes: { value: String(data?.programmes.filter((p) => p.is_active).length ?? 0), sub: `Active, across ${new Set(data?.programmes.map((p) => p.department_id)).size} departments` },
    departments: { value: String(data?.departments.filter((d) => d.is_active).length ?? 0), sub: data?.departments.some((d) => !d.is_active) ? `Active, ${data.departments.length} in total` : 'All active' },
    levels: { value: String(data?.levels.filter((l) => l.is_active).length ?? 0), sub: data?.levels.length ? data.levels.map((l) => l.code).join(' · ') : 'None yet' },
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Academic setup"
        description="The calendar, programmes, departments and levels that bills and reports are built on."
        actions={
          canManage && (
            <Button variant="primary" size="lg" icon={<AddIcon className="size-[18px]" strokeWidth={1.75} aria-hidden />} onClick={addAction[tab].open}>
              {addAction[tab].label}
            </Button>
          )
        }
      />

      {/* Summary cards double as the tabs */}
      <div role="tablist" aria-label="Academic setup" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {TABS.map((t) => {
          const on = tab === t.key
          return (
            <button
              key={t.key}
              id={`tab-${t.key}`}
              role="tab"
              type="button"
              aria-selected={on}
              aria-controls="academic-panel"
              onClick={() => setTab(t.key)}
              className={cx(
                'group flex min-w-0 flex-col items-start rounded-2xl border bg-surface p-4 text-left shadow-card transition-[border-color,box-shadow] sm:p-5',
                on ? 'border-accent shadow-[0_0_0_1px_var(--color-accent)]' : 'border-line hover:border-line-strong',
              )}
            >
              <span className="flex w-full items-center gap-3">
                <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-[10px] sm:size-10', t.chip)}>
                  <t.icon className="size-5" strokeWidth={1.75} aria-hidden />
                </span>
                <span className={cx('truncate text-sm font-medium sm:text-base', on ? 'text-ink' : 'text-ink-2')}>
                  {t.short ? (
                    <>
                      <span className="sm:hidden">{t.short}</span>
                      <span className="hidden sm:inline">{t.label}</span>
                    </>
                  ) : (
                    t.label
                  )}
                </span>
              </span>
              {data ? (
                <>
                  <span className={cx('mt-3 truncate font-display font-semibold text-ink', t.key === 'calendar' ? 'text-lg' : 'figure text-2xl leading-none')}>{summary[t.key].value}</span>
                  <span className="mt-1.5 w-full truncate text-sm text-ink-3">{summary[t.key].sub}</span>
                </>
              ) : (
                <span className="mt-3 flex w-full flex-col gap-2" aria-hidden>
                  <Skeleton className="h-6 w-1/2" />
                  <Skeleton className="h-3.5 w-3/4" />
                </span>
              )}
            </button>
          )
        })}
      </div>

      {error && (
        <Banner tone="danger" action={<Button size="sm" onClick={reload}>Try again</Button>}>
          Academic setup could not load. {error}
        </Banner>
      )}

      <div id="academic-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === 'calendar' && (
          <Calendar
            years={data?.academic_years}
            canManage={canManage}
            onAddYear={() => setEditing({ kind: 'year' })}
            onEditYear={(y) => setEditing({ kind: 'year', row: y })}
            onAddSemester={(y) => setEditing({ kind: 'semester', yearId: y.id })}
            onEditSemester={(s, y) => setEditing({ kind: 'semester', row: s, yearId: y.id })}
            onMakeCurrent={(s, y) => setMakeCurrent({ semester: s, year: y })}
          />
        )}
        {tab === 'programmes' && <Programmes data={data ?? undefined} loading={loading} canManage={canManage} onEdit={(row) => setEditing({ kind: 'programme', row })} onAdd={() => setEditing({ kind: 'programme' })} onAddDepartment={() => setEditing({ kind: 'department' })} />}
        {tab === 'departments' && <Departments rows={data?.departments ?? []} loading={loading} canManage={canManage} onEdit={(row) => setEditing({ kind: 'department', row })} onAdd={() => setEditing({ kind: 'department' })} />}
        {tab === 'levels' && <Levels rows={data?.levels ?? []} loading={loading} canManage={canManage} onEdit={(row) => setEditing({ kind: 'level', row })} onAdd={() => setEditing({ kind: 'level' })} />}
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

      <ConfirmDialog open={makeCurrent !== null} busy={busy} title="Change the current period?" confirmLabel="Make current" onCancel={() => setMakeCurrent(null)} onConfirm={confirmCurrent}>
        {makeCurrent && (
          <>
            <span className="font-medium text-ink">
              {makeCurrent.year.name} · {makeCurrent.semester.name}
            </span>{' '}
            becomes the default period for new bills and reports. Existing bills keep their own period.
          </>
        )}
      </ConfirmDialog>
    </div>
  )
}

/* ── Calendar ─────────────────────────────────────────────────────────── */

function Progress({ value, tone = 'accent' }: { value: number; tone?: 'accent' | 'blue' | 'muted' }) {
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden>
      <span className={cx('block h-full rounded-full', tone === 'accent' ? 'bg-accent' : tone === 'blue' ? 'bg-blue' : 'bg-line-strong')} style={{ width: `${Math.round(value * 100)}%` }} />
    </span>
  )
}

const iconBtn = 'flex size-9 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent'

function Calendar({
  years,
  canManage,
  onAddYear,
  onEditYear,
  onAddSemester,
  onEditSemester,
  onMakeCurrent,
}: {
  years: AcademicYear[] | undefined
  canManage: boolean
  onAddYear: () => void
  onEditYear: (y: AcademicYear) => void
  onAddSemester: (y: AcademicYear) => void
  onEditSemester: (s: Semester, y: AcademicYear) => void
  onMakeCurrent: (s: Semester, y: AcademicYear) => void
}) {
  if (!years) {
    return (
      <div className="flex flex-col gap-6">
        <CardSkeleton lines={4} />
        <CardSkeleton lines={3} />
      </div>
    )
  }
  if (years.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-surface shadow-card">
        <EmptyState icon={CalendarDays} title="No academic years yet" action={canManage && <Button variant="primary" onClick={onAddYear}>Add academic year</Button>}>
          Start with the year now running, for example 2026/2027, then add its semesters.
        </EmptyState>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {years.map((y) => {
        const ys = span(y.starts_on, y.ends_on)
        const canAddSemester = y.status !== 'closed' && y.semesters.length < 3
        return (
          <section key={y.id} aria-labelledby={`year-${y.id}`} className={cx('rounded-2xl border bg-surface shadow-card', y.is_current ? 'border-accent/40' : 'border-line')}>
            <header className="flex flex-col gap-4 px-5 pt-5 pb-4 sm:flex-row sm:items-center sm:gap-6 sm:px-6">
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <span className={cx('flex size-12 shrink-0 items-center justify-center rounded-xl', y.is_current ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-ink-2')}>
                  <CalendarRange className="size-6" strokeWidth={1.75} aria-hidden />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 id={`year-${y.id}`} className="figure text-xl font-semibold text-ink">
                      {y.name}
                    </h2>
                    {y.is_current && <StatusPill tone="success">Current year</StatusPill>}
                    {y.status === 'open' && !y.is_current && <StatusPill tone="info">Open</StatusPill>}
                    {y.status === 'planned' && <StatusPill tone="warning">Planned</StatusPill>}
                    {y.status === 'closed' && <StatusPill tone="info">Closed</StatusPill>}
                  </div>
                  <p className="mt-0.5 text-sm text-ink-3">
                    {dateLabel(y.starts_on)} – {dateLabel(y.ends_on)}
                    {ys.phase === 'running' && ` · ${ys.left} days left`}
                  </p>
                </div>
              </div>
              {canManage && (
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="quiet" onClick={() => onEditYear(y)} icon={<Pencil className="size-4" strokeWidth={1.75} aria-hidden />}>
                    Edit year
                  </Button>
                  {canAddSemester && (
                    <Button size="sm" onClick={() => onAddSemester(y)} icon={<Plus className="size-4" strokeWidth={1.75} aria-hidden />}>
                      Add semester
                    </Button>
                  )}
                </div>
              )}
            </header>
            {ys.phase === 'running' && (
              <div className="px-5 pb-4 sm:px-6">
                <Progress value={ys.progress} tone="blue" />
              </div>
            )}

            <div className="border-t border-line bg-surface-2/40 p-4 sm:p-5">
              {y.semesters.length === 0 ? (
                <p className="px-1 py-2 text-sm text-ink-3">No semesters yet. {canManage && canAddSemester && 'Add the first one to set the dates bills use.'}</p>
              ) : (
                <ol className={cx('grid gap-4', y.semesters.length >= 2 && 'md:grid-cols-2', y.semesters.length === 3 && 'xl:grid-cols-3')}>
                  {y.semesters.map((s) => {
                    const ss = span(s.starts_on, s.ends_on)
                    return (
                      <li key={s.id} className={cx('flex flex-col rounded-xl border bg-surface p-4', s.is_current ? 'border-accent shadow-[0_0_0_1px_var(--color-accent)]' : 'border-line')}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold tracking-wide text-ink-3 uppercase">Semester {s.sequence}</p>
                            <h3 className="mt-0.5 truncate text-md font-semibold text-ink">{s.name}</h3>
                          </div>
                          {s.is_current ? (
                            <StatusPill tone="success">Current</StatusPill>
                          ) : ss.phase === 'running' ? (
                            <StatusPill tone="warning">Running</StatusPill>
                          ) : ss.phase === 'upcoming' ? (
                            <Tag tone="blue">Upcoming</Tag>
                          ) : (
                            <Tag tone="neutral">Finished</Tag>
                          )}
                        </div>
                        <p className="mt-2 text-sm text-ink-2 tabular">
                          {dateLabel(s.starts_on)} – {dateLabel(s.ends_on)}
                        </p>
                        <div className="mt-3 flex items-center gap-3">
                          <Progress value={ss.progress} tone={s.is_current ? 'accent' : ss.phase === 'finished' ? 'muted' : 'blue'} />
                          <span className="shrink-0 text-sm text-ink-3 tabular">
                            {ss.phase === 'running' ? `${ss.left} days left` : ss.phase === 'upcoming' ? `Starts in ${ss.left} days` : `${ss.weeks} weeks`}
                          </span>
                        </div>
                        {canManage && (
                          <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                            {!s.is_current && y.status !== 'closed' ? (
                              <Button size="sm" onClick={() => onMakeCurrent(s, y)}>
                                Make current
                              </Button>
                            ) : (
                              <span className="text-sm text-ink-3">{s.is_current ? 'Default for new bills' : 'Year closed'}</span>
                            )}
                            <button type="button" className={iconBtn} onClick={() => onEditSemester(s, y)} aria-label={`Edit ${s.name}, ${y.name}`}>
                              <Pencil className="size-4" strokeWidth={1.75} />
                            </button>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ol>
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}

/* ── Tables ───────────────────────────────────────────────────────────── */

function useFilter<T>(rows: T[], text: (r: T) => string) {
  const [q, setQ] = useState('')
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return needle ? rows.filter((r) => text(r).toLowerCase().includes(needle)) : rows
  }, [rows, q, text])
  return { q, setQ, filtered }
}

const EditButton = ({ onClick, label }: { onClick: () => void; label: string }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-line-strong bg-surface px-3 text-sm font-medium text-ink shadow-[0_1px_2px_rgb(16_24_40/0.05)] transition-colors hover:bg-accent-soft hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
  >
    <Pencil className="size-4" strokeWidth={1.75} aria-hidden />
    <span className="hidden sm:inline">Edit</span>
  </button>
)

const Code = ({ children }: { children: string | number }) => <span className="inline-flex h-7 items-center rounded-md border border-line bg-surface-2 px-2 font-mono text-sm font-semibold text-ink">{children}</span>

const ActivePill = ({ active }: { active: boolean }) => (active ? <StatusPill tone="success">Active</StatusPill> : <StatusPill tone="info">Inactive</StatusPill>)

const programmeText = (p: Programme) => `${p.code} ${p.name} ${p.department_name}`
const departmentText = (d: Department) => `${d.code} ${d.name} ${d.description}`
const levelText = (l: Level) => `${l.code} ${l.name}`

function Programmes({ data, loading, canManage, onEdit, onAdd, onAddDepartment }: { data?: Overview; loading: boolean; canManage: boolean; onEdit: (p: Programme) => void; onAdd: () => void; onAddDepartment: () => void }) {
  const [dept, setDept] = useState('')
  const rows = useMemo(() => (data?.programmes ?? []).filter((p) => !dept || String(p.department_id) === dept), [data, dept])
  const { q, setQ, filtered } = useFilter(rows, programmeText)
  const hasDepartments = (data?.departments.length ?? 0) > 0
  return (
    <DataTable<Programme>
      caption="Programmes"
      loading={loading}
      rows={filtered}
      rowKey={(p) => p.id}
      toolbar={
        <>
          <TableSearch value={q} onChange={setQ} placeholder="Search programmes" label="Search programmes" />
          <Select compact aria-label="Department" value={dept} onChange={(e) => setDept(e.target.value)} placeholder="All departments" options={(data?.departments ?? []).map((d) => ({ value: String(d.id), label: d.name }))} className="sm:w-60" />
        </>
      }
      empty={
        q || dept ? (
          <EmptyState icon={BookOpen} title="No programmes match">Try another search or department.</EmptyState>
        ) : (
          <EmptyState
            icon={BookOpen}
            title="No programmes yet"
            action={canManage && (hasDepartments ? <Button variant="primary" size="sm" onClick={onAdd}>Add programme</Button> : <Button variant="primary" size="sm" onClick={onAddDepartment}>Add department</Button>)}
          >
            {hasDepartments ? 'Add the programmes the college runs, for example Registered General Nursing.' : 'Add a department first; every programme belongs to one.'}
          </EmptyState>
        )
      }
      columns={[
        { key: 'code', header: 'Code', className: 'w-px', cell: (p) => <Code>{p.code}</Code> },
        {
          key: 'name',
          header: 'Programme',
          cell: (p) => (
            <div className="min-w-0 py-2">
              <p className={cx('font-medium', p.is_active ? 'text-ink' : 'text-ink-2')}>{p.name}</p>
              <p className="text-sm text-ink-3">{p.department_name}</p>
            </div>
          ),
        },
        {
          key: 'award',
          header: 'Award',
          hideBelow: 'md',
          cell: (p) => {
            const a = AWARDS.find((x) => x.value === p.award) ?? AWARDS[3]
            return (
              <span className="flex items-center gap-2">
                <Tag tone={a.tone}>{a.label}</Tag>
                <span className="text-sm text-ink-2">
                  {p.duration_years} year{p.duration_years === 1 ? '' : 's'}
                </span>
              </span>
            )
          },
        },
        { key: 'status', header: 'Status', hideBelow: 'md', cell: (p) => <ActivePill active={p.is_active} /> },
        ...(canManage ? [{ key: 'edit', header: <span className="sr-only">Actions</span>, align: 'right' as const, className: 'w-px', cell: (p: Programme) => <EditButton onClick={() => onEdit(p)} label={`Edit ${p.name}`} /> }] : []),
      ]}
    />
  )
}

function Departments({ rows, loading, canManage, onEdit, onAdd }: { rows: Department[]; loading: boolean; canManage: boolean; onEdit: (d: Department) => void; onAdd: () => void }) {
  const { q, setQ, filtered } = useFilter(rows, departmentText)
  return (
    <DataTable<Department>
      caption="Departments"
      loading={loading}
      rows={filtered}
      rowKey={(d) => d.id}
      toolbar={<TableSearch value={q} onChange={setQ} placeholder="Search departments" label="Search departments" />}
      empty={
        q ? (
          <EmptyState icon={Building2} title="No departments match">Try another search.</EmptyState>
        ) : (
          <EmptyState icon={Building2} title="No departments yet" action={canManage && <Button variant="primary" size="sm" onClick={onAdd}>Add department</Button>}>
            Add the college's departments, for example Nursing and Midwifery.
          </EmptyState>
        )
      }
      columns={[
        { key: 'code', header: 'Code', className: 'w-px', cell: (d) => <Code>{d.code}</Code> },
        {
          key: 'name',
          header: 'Department',
          cell: (d) => (
            <div className="min-w-0 py-2">
              <p className={cx('font-medium', d.is_active ? 'text-ink' : 'text-ink-2')}>{d.name}</p>
              {d.description && <p className="max-w-[48ch] truncate text-sm text-ink-3">{d.description}</p>}
            </div>
          ),
        },
        {
          key: 'n',
          header: 'Programmes',
          align: 'right',
          hideBelow: 'md',
          cell: (d) => <span className={cx('font-semibold', d.programme_count ? 'text-ink' : 'text-ink-3')}>{d.programme_count}</span>,
        },
        { key: 'status', header: 'Status', hideBelow: 'md', cell: (d) => <ActivePill active={d.is_active} /> },
        ...(canManage ? [{ key: 'edit', header: <span className="sr-only">Actions</span>, align: 'right' as const, className: 'w-px', cell: (d: Department) => <EditButton onClick={() => onEdit(d)} label={`Edit ${d.name}`} /> }] : []),
      ]}
    />
  )
}

function Levels({ rows, loading, canManage, onEdit, onAdd }: { rows: Level[]; loading: boolean; canManage: boolean; onEdit: (l: Level) => void; onAdd: () => void }) {
  const { q, setQ, filtered } = useFilter(rows, levelText)
  return (
    <DataTable<Level>
      caption="Levels"
      loading={loading}
      rows={filtered}
      rowKey={(l) => l.id}
      toolbar={<TableSearch value={q} onChange={setQ} placeholder="Search levels" label="Search levels" />}
      empty={
        <EmptyState icon={Layers} title={q ? 'No levels match' : 'No levels yet'} action={!q && canManage && <Button variant="primary" size="sm" onClick={onAdd}>Add level</Button>}>
          {q ? 'Try another search.' : 'Add the levels students move through, for example 100, 200 and 300.'}
        </EmptyState>
      }
      columns={[
        {
          key: 'code',
          header: 'Level',
          cell: (l) => (
            <span className="flex items-center gap-3 py-2">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-amber-soft font-display text-base font-bold text-amber-ink tabular">{l.code}</span>
              <span className={cx('font-medium', l.is_active ? 'text-ink' : 'text-ink-2')}>{l.name}</span>
            </span>
          ),
        },
        { key: 'status', header: 'Status', cell: (l) => <ActivePill active={l.is_active} /> },
        ...(canManage ? [{ key: 'edit', header: <span className="sr-only">Actions</span>, align: 'right' as const, className: 'w-px', cell: (l: Level) => <EditButton onClick={() => onEdit(l)} label={`Edit ${l.name}`} /> }] : []),
      ]}
    />
  )
}

/* ── Add / edit panel ─────────────────────────────────────────────────── */

const KIND: Record<Editing['kind'], { title: string; path: string; noun: string; icon: LucideIcon; tone: 'brand' | 'orange' | 'blue' | 'amber' }> = {
  department: { title: 'department', path: '/academic/departments', noun: 'Department', icon: Building2, tone: 'blue' },
  programme: { title: 'programme', path: '/academic/programmes', noun: 'Programme', icon: BookOpen, tone: 'orange' },
  level: { title: 'level', path: '/academic/levels', noun: 'Level', icon: Layers, tone: 'amber' },
  year: { title: 'academic year', path: '/academic/years', noun: 'Academic year', icon: CalendarRange, tone: 'brand' },
  semester: { title: 'semester', path: '/academic/semesters', noun: 'Semester', icon: CalendarDays, tone: 'brand' },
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
  const m = KIND[editing.kind]
  const year = editing.kind === 'semester' ? data.academic_years.find((y) => y.id === editing.yearId) : undefined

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

  const description: Record<Editing['kind'], string> = {
    department: 'Every programme belongs to a department.',
    programme: 'Students are admitted to a programme; fees are set per programme and level.',
    level: 'The year of study students are billed at.',
    year: 'The college year that semesters and bills belong to.',
    semester: year ? `Part of ${year.name}.` : 'A billing period within the academic year.',
  }

  return (
    <SidePanel
      open
      icon={m.icon}
      tone={m.tone}
      title={`${isNew ? 'Add' : 'Edit'} ${m.title}`}
      description={description[editing.kind]}
      onClose={onClose}
      footer={
        <>
          <Button size="lg" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="lg" type="submit" form="academic-form" loading={saving}>
            {isNew ? `Add ${m.title}` : 'Save changes'}
          </Button>
        </>
      }
    >
      <form id="academic-form" onSubmit={submit} noValidate className="flex flex-col gap-5">
        {error && <Alert tone="danger">{error}</Alert>}

        {editing.kind === 'department' && (
          <PanelSection title="Details">
            <div className="grid gap-4 min-[420px]:grid-cols-[8rem_1fr]">
              <TextField label="Code" placeholder="e.g. NUR" value={form.code as string} onChange={set('code')} error={errors.code} />
              <TextField label="Name" value={form.name as string} onChange={set('name')} error={errors.name} />
            </div>
            <TextField label="Description (optional)" value={form.description as string} onChange={set('description')} error={errors.description} />
          </PanelSection>
        )}

        {editing.kind === 'programme' && (
          <>
            <PanelSection title="Details">
              <Select
                label="Department"
                value={form.department_id as string}
                onChange={set('department_id')}
                error={errors.department_id}
                placeholder="Choose a department"
                options={data.departments.filter((d) => d.is_active || String(d.id) === form.department_id).map((d) => ({ value: String(d.id), label: d.name }))}
              />
              <div className="grid gap-4 min-[420px]:grid-cols-[8rem_1fr]">
                <TextField label="Code" placeholder="e.g. RGN" value={form.code as string} onChange={set('code')} error={errors.code} />
                <TextField label="Programme name" value={form.name as string} onChange={set('name')} error={errors.name} />
              </div>
            </PanelSection>
            <PanelSection title="Award">
              <div className="grid grid-cols-2 gap-4">
                <Select label="Award" value={form.award as string} onChange={set('award')} options={AWARDS} error={errors.award} />
                <TextField label="Duration (years)" type="number" min={1} max={6} value={form.duration_years as string} onChange={set('duration_years')} error={errors.duration_years} />
              </div>
            </PanelSection>
          </>
        )}

        {editing.kind === 'level' && (
          <PanelSection title="Details">
            <div className="grid gap-4 min-[420px]:grid-cols-[8rem_1fr]">
              <TextField label="Level" type="number" step={100} min={100} placeholder="400" value={form.code as string} onChange={set('code')} error={errors.code} />
              <TextField label="Name (optional)" placeholder="Level 400" value={form.name as string} onChange={set('name')} error={errors.name} />
            </div>
          </PanelSection>
        )}

        {editing.kind === 'year' && (
          <>
            <PanelSection title="Details">
              <TextField label="Academic year" placeholder="2026/2027" value={form.name as string} onChange={set('name')} error={errors.name} />
              <div className="grid grid-cols-2 gap-4">
                <TextField label="Starts" type="date" value={form.starts_on as string} onChange={set('starts_on')} error={errors.starts_on} />
                <TextField label="Ends" type="date" value={form.ends_on as string} onChange={set('ends_on')} error={errors.ends_on} />
              </div>
            </PanelSection>
            <PanelSection title="Status" description="Closed years keep their records but cannot be made current.">
              <div role="radiogroup" aria-label="Status" className="grid grid-cols-3 gap-2">
                {(['planned', 'open', 'closed'] as const).map((st) => {
                  const on = form.status === st
                  return (
                    <label
                      key={st}
                      className={cx(
                        'flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[10px] border text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
                        on ? 'border-accent bg-accent-soft/60 text-ink' : 'border-line text-ink-2 hover:border-line-strong hover:text-ink',
                      )}
                    >
                      <input type="radio" name="year-status" value={st} checked={on} onChange={() => setForm({ ...form, status: st })} className="sr-only" />
                      {st[0].toUpperCase() + st.slice(1)}
                    </label>
                  )
                })}
              </div>
              {errors.status && <p className="text-sm text-danger">{errors.status}</p>}
            </PanelSection>
          </>
        )}

        {editing.kind === 'semester' && (
          <PanelSection title="Details">
            <div className="grid gap-4 min-[420px]:grid-cols-[1fr_8rem]">
              <TextField label="Name" value={form.name as string} onChange={set('name')} error={errors.name} />
              <Select
                label="Order"
                value={form.sequence as string}
                onChange={set('sequence')}
                error={errors.sequence}
                options={[
                  { value: '1', label: '1st' },
                  { value: '2', label: '2nd' },
                  { value: '3', label: '3rd' },
                ]}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <TextField label="Starts" type="date" value={form.starts_on as string} onChange={set('starts_on')} error={errors.starts_on} />
              <TextField label="Ends" type="date" value={form.ends_on as string} onChange={set('ends_on')} error={errors.ends_on} />
            </div>
          </PanelSection>
        )}

        {'is_active' in form && (
          <Switch
            label="Active"
            description="Inactive records stay on old bills but cannot be chosen for new ones."
            checked={form.is_active as boolean}
            onChange={(v) => setForm({ ...form, is_active: v })}
          />
        )}
      </form>
    </SidePanel>
  )
}
