import { Bell, CalendarDays, ChevronDown, ChevronRight, CircleHelp, KeyRound, LogOut, Mail, Menu, Phone } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { navigation, type NavItem } from '../app/navigation'
import { useAuth } from '../auth/AuthProvider'
import { cx } from '../lib/cx'
import { attentionItems, type Overview } from '../lib/dashboard'
import { useApi } from '../lib/useApi'

type Period = { year: string; semester: string; days_left: number } | null

/**
 * Sticky 64px top bar. Left: menu button (phones) + breadcrumb.
 * Right: semester chip (opens Academic setup), notification bell, help, user menu.
 */
export function Topbar({ onMenu, menuOpen }: { onMenu: () => void; menuOpen: boolean }) {
  const location = useLocation()
  const current = findCurrent(location.pathname)
  const { can } = useAuth()
  const { data } = useApi<{ period: Period }>('/academic/current')
  const period = data?.period ?? null
  const ended = period?.days_left === 0

  const chipBody = (
    <>
      <CalendarDays className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
      <span className="truncate">{period ? `${period.semester} · ${period.year}` : 'No current semester'}</span>
      {ended && <span className="rounded-full bg-warn px-1.5 text-[0.6875rem] font-semibold text-white">Ended</span>}
    </>
  )
  const chipClass = cx(
    'hidden h-9 max-w-[18rem] items-center gap-2 rounded-full border px-3.5 text-sm font-medium md:inline-flex',
    !period || ended ? 'border-warn/30 bg-warn-soft text-warn' : 'border-line bg-surface text-ink-2',
  )

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface px-4 sm:px-8">
      <button
        type="button"
        onClick={onMenu}
        className="-ml-1 flex size-10 shrink-0 items-center justify-center rounded-[10px] text-ink-2 hover:bg-surface-2 lg:hidden"
        aria-label="Open menu"
        aria-expanded={menuOpen}
      >
        <Menu className="size-[22px]" strokeWidth={1.75} />
      </button>

      <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1.5 text-base">
        {current?.section && (
          <>
            <span className="hidden shrink-0 text-ink-3 sm:inline">{current.section}</span>
            <ChevronRight className="hidden size-4 shrink-0 text-ink-3 sm:block" aria-hidden />
          </>
        )}
        <span aria-current="page" className="truncate font-semibold text-ink">
          {current?.item.label ?? 'Accounts Office'}
        </span>
      </nav>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {can('academic.view') ? (
          <Link to="/admin/academic" className={cx(chipClass, 'hover:border-accent/40 hover:text-accent')} title="Open Academic setup">
            {chipBody}
          </Link>
        ) : (
          <span className={chipClass}>{chipBody}</span>
        )}
        <Notifications />
        <Help />
        <span className="mx-1 hidden h-7 w-px bg-line sm:block" aria-hidden />
        <UserMenu />
      </div>
    </header>
  )
}

/* ── Popover plumbing ────────────────────────────────────────────────── */

function usePopover() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const location = useLocation()
  useEffect(() => setOpen(false), [location.pathname])
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])
  return { open, setOpen, ref }
}

function IconButton({ label, onClick, expanded, children }: { label: string; onClick: () => void; expanded: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-haspopup="dialog"
      aria-expanded={expanded}
      title={label}
      className={cx('relative flex size-10 items-center justify-center rounded-full text-ink-2 transition-colors', expanded ? 'bg-surface-2 text-ink' : 'hover:bg-surface-2 hover:text-ink')}
    >
      {children}
    </button>
  )
}

function Panel({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div role="dialog" aria-label={title} className={cx('absolute right-0 mt-2 overflow-hidden rounded-2xl border border-line bg-surface shadow-float', className)}>
      <p className="border-b border-line px-4 py-3 text-md font-semibold text-ink">{title}</p>
      {children}
    </div>
  )
}

/* ── Notifications: live "needs attention" items ─────────────────────── */

function Notifications() {
  const { can, institution } = useAuth()
  const { open, setOpen, ref } = usePopover()
  const { data } = useApi<Overview>(can('dashboard.view') ? '/dashboard/overview' : null)
  const items = attentionItems(data, institution, can)
  const urgent = items.filter((i) => i.tone !== 'info').length

  return (
    <div ref={ref} className="relative">
      <IconButton label={urgent > 0 ? `Notifications, ${urgent} need attention` : 'Notifications'} onClick={() => setOpen((o) => !o)} expanded={open}>
        <Bell className="size-5" strokeWidth={1.75} />
        {urgent > 0 && (
          <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[0.6875rem] leading-4 font-bold text-white tabular">
            {urgent}
          </span>
        )}
      </IconButton>
      {open && (
        <Panel title="Needs attention" className="w-[22rem] max-w-[calc(100vw-2rem)]">
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-base text-ink-3">Nothing needs your attention right now.</p>
          ) : (
            <ul className="max-h-[22rem] divide-y divide-line overflow-y-auto">
              {items.map((i) => (
                <li key={i.id}>
                  <Link to={i.to} className="flex gap-3 px-4 py-3.5 hover:bg-surface-2/60">
                    <span className={cx('mt-1.5 size-2 shrink-0 rounded-full', i.tone === 'danger' ? 'bg-danger' : i.tone === 'warning' ? 'bg-warn' : 'bg-ink-3')} aria-hidden />
                    <span className="min-w-0">
                      <span className="block text-base font-medium text-ink">{i.title}</span>
                      <span className="block text-sm text-ink-3">{i.detail}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </div>
  )
}

/* ── Help ───────────────────────────────────────────────────────────── */

function Help() {
  const { institution } = useAuth()
  const { open, setOpen, ref } = usePopover()
  return (
    <div ref={ref} className="relative">
      <IconButton label="Help" onClick={() => setOpen((o) => !o)} expanded={open}>
        <CircleHelp className="size-5" strokeWidth={1.75} />
      </IconButton>
      {open && (
        <Panel title="Help" className="w-[20rem] max-w-[calc(100vw-2rem)]">
          <div className="px-4 py-3.5">
            <p className="text-sm font-semibold text-ink-2">Accounts Office</p>
            {institution.email || institution.phone ? (
              <ul className="mt-2 space-y-2 text-base">
                {institution.email && (
                  <li>
                    <a href={`mailto:${institution.email}`} className="flex items-center gap-2.5 text-accent hover:underline">
                      <Mail className="size-4" strokeWidth={1.75} aria-hidden />
                      {institution.email}
                    </a>
                  </li>
                )}
                {institution.phone && (
                  <li>
                    <a href={`tel:${institution.phone.replace(/\s/g, '')}`} className="flex items-center gap-2.5 text-accent hover:underline">
                      <Phone className="size-4" strokeWidth={1.75} aria-hidden />
                      {institution.phone}
                    </a>
                  </li>
                )}
              </ul>
            ) : (
              <p className="mt-1.5 text-sm text-ink-3">Contact details have not been added yet (Settings › Institution).</p>
            )}
          </div>
          <div className="border-t border-line px-4 py-3.5">
            <p className="text-sm font-semibold text-ink-2">Keyboard shortcuts</p>
            <dl className="mt-2 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 text-base text-ink-2">
              <dt>
                <kbd className="rounded-md border border-line-strong bg-surface-2 px-1.5 text-xs font-semibold text-ink">/</kbd>
              </dt>
              <dd>Search the menu</dd>
              <dt>
                <kbd className="rounded-md border border-line-strong bg-surface-2 px-1.5 text-xs font-semibold text-ink">Esc</kbd>
              </dt>
              <dd>Close menus and panels</dd>
            </dl>
          </div>
        </Panel>
      )}
    </div>
  )
}

/* ── User menu ──────────────────────────────────────────────────────── */

function UserMenu() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const { open, setOpen, ref } = usePopover()
  const [busy, setBusy] = useState(false)
  if (!user) return null

  const run = async () => {
    setBusy(true)
    try {
      await signOut()
    } finally {
      navigate('/sign-in?signed_out=1', { replace: true })
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cx('flex items-center gap-2 rounded-full py-1 pr-2 pl-1 transition-colors', open ? 'bg-surface-2' : 'hover:bg-surface-2')}
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-accent font-display text-xs font-bold text-white" aria-hidden>
          {initials(user.full_name)}
        </span>
        <span className="hidden max-w-[10rem] truncate text-base font-medium text-ink xl:block">{firstName(user.full_name)}</span>
        <ChevronDown className={cx('size-4 text-ink-3 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-line bg-surface shadow-float">
          <div className="border-b border-line px-4 py-3.5">
            <p className="truncate text-base font-semibold text-ink">{user.full_name}</p>
            <p className="truncate text-sm text-ink-3">{user.email}</p>
            <p className="mt-1 text-sm text-ink-2">{user.role.name}</p>
          </div>
          <div className="p-1.5">
            <Link role="menuitem" to="/account/password" className="flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-base text-ink hover:bg-surface-2">
              <KeyRound className="size-4 text-ink-3" strokeWidth={1.75} aria-hidden />
              Change password
            </Link>
            <button
              role="menuitem"
              type="button"
              onClick={run}
              disabled={busy}
              className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-left text-base text-danger hover:bg-danger-soft disabled:opacity-60"
            >
              <LogOut className="size-4" strokeWidth={1.75} aria-hidden />
              {busy ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── helpers ────────────────────────────────────────────────────────── */

export function firstName(full: string): string {
  return full.replace(/^(DEMO|Mr|Mrs|Ms|Dr|Prof)\.?\s+/i, '').split(/\s+/)[0] ?? full
}

function initials(name: string): string {
  const parts = name.replace(/^(demo|mr|mrs|ms|dr|prof)\.?\s+/i, '').split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

function findCurrent(pathname: string): { item: NavItem; section: string | null } | null {
  let best: { item: NavItem; section: string | null } | null = null
  for (const section of navigation) {
    for (const item of section.items) {
      const match = item.to === '/' ? pathname === '/' : pathname === item.to || pathname.startsWith(item.to + '/')
      if (match && (!best || item.to.length > best.item.to.length)) best = { item, section: section.title }
    }
  }
  return best
}
