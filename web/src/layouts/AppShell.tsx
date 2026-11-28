import { ChevronDown, ChevronRight, KeyRound, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { navigation, type NavItem } from '../app/navigation'
import { useAuth } from '../auth/AuthProvider'
import { NursingLamp } from '../components/NursingLamp'
import { Seal } from '../components/Seal'
import { cx } from '../lib/cx'
import { setupSteps, type Overview } from '../lib/dashboard'
import { useApi } from '../lib/useApi'

type Period = { year: string; semester: string; days_left: number } | null

const COLLAPSE_KEY = 'kntc.sidebar.collapsed'

/**
 * Signed-in frame. Deep green sidebar (collapsible to icons, remembered per browser): crest, menu search,
 * rounded items with count badges, and a setup-progress card. White sticky top bar: breadcrumb,
 * current period and date, and the account menu (the one place to sign out).
 */
export function AppShell() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === '1'
    } catch {
      return false
    }
  })
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0')
    } catch {
      // storage unavailable (private mode): the choice just isn't remembered
    }
  }, [collapsed])
  useEffect(() => setDrawerOpen(false), [location.pathname])
  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawerOpen])

  return (
    <div className="min-h-dvh bg-paper">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>

      <aside
        className={cx(
          'fixed inset-y-0 left-0 z-30 hidden bg-accent-deep transition-[width] duration-200 ease-out lg:block',
          collapsed ? 'w-[5.25rem]' : 'w-[19.5rem]',
        )}
      >
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute inset-0 bg-ink/45" aria-label="Close menu" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[min(19.5rem,88vw)] bg-accent-deep shadow-float">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="absolute top-4 right-3 z-10 flex size-9 items-center justify-center rounded-md text-white/80 hover:bg-white/10 hover:text-white"
            >
              <X className="size-5" strokeWidth={1.75} />
            </button>
            <Sidebar collapsed={false} />
          </div>
        </div>
      )}

      <div className={cx('flex min-h-dvh flex-col transition-[padding] duration-200 ease-out', collapsed ? 'lg:pl-[5.25rem]' : 'lg:pl-[19.5rem]')}>
        <TopBar onMenu={() => setDrawerOpen(true)} drawerOpen={drawerOpen} />
        <main id="main" className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[80rem] px-4 py-6 sm:px-8 sm:py-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

/* ───────────────────────────── Sidebar ───────────────────────────── */

function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle?: () => void }) {
  const { can, institution } = useAuth()
  const [query, setQuery] = useState('')
  const { data } = useApi<Overview>(can('dashboard.view') ? '/dashboard/overview' : null)
  const steps = setupSteps(data, institution, can)
  const stepsDone = steps.filter((s) => s.done).length

  // Count badges, from real data only.
  const badges: Record<string, number | undefined> = {
    '/admin/users': data?.staff?.pending_reset_requests || undefined,
  }

  const q = query.trim().toLowerCase()
  const visible = navigation.map((section) => ({
    ...section,
    items: section.items.filter((item) => can(...item.permissions) && (!q || item.label.toLowerCase().includes(q))),
  }))
  const nothingFound = q !== '' && visible.every((s) => s.items.length === 0)

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      {/* Signature: the crest's lamp, as a faint watermark */}
      <NursingLamp mono className="pointer-events-none absolute -bottom-8 -left-12 w-72 text-white/[0.045]" />

      {/* Identity */}
      <div className={cx('flex h-[4.5rem] shrink-0 items-center gap-3', collapsed ? 'justify-center px-2' : 'px-6 pr-12 lg:pr-6')}>
        <Seal size="sm" />
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <p className="font-display text-md font-bold tracking-wide text-white">{institution.short_name || 'KNTC'}</p>
            <p className="truncate text-xs text-brand-pale">Accounts Office</p>
          </div>
        )}
      </div>

      {/* Menu search */}
      {!collapsed && (
        <div className="relative px-5 pb-2">
          <Search className="pointer-events-none absolute top-1/2 left-[2.15rem] size-4 -translate-y-1/2 text-white/60" strokeWidth={1.75} aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search menu"
            aria-label="Search the menu"
            className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.08] pr-3 pl-10 text-base text-white placeholder:text-white/55 focus:border-white/30 focus:bg-white/[0.12] focus:outline-none"
          />
        </div>
      )}

      {/* Navigation */}
      <nav className={cx('relative flex-1 overflow-y-auto py-4', collapsed ? 'px-3' : 'px-5')} aria-label="Main">
        {visible.map((section, i) => {
          if (section.items.length === 0) return null
          return (
            <div key={i} className={cx(i > 0 && 'mt-5')}>
              {section.title &&
                (collapsed ? (
                  <div className="mx-auto mb-3 h-px w-8 bg-white/15" aria-hidden />
                ) : (
                  <p className="mb-2 px-3 text-[0.6875rem] font-semibold tracking-[0.14em] text-brand-pale/60 uppercase">{section.title}</p>
                ))}
              <ul className="flex flex-col gap-1">
                {section.items.map((item) => (
                  <NavRow key={item.to} item={item} collapsed={collapsed} badge={badges[item.to]} />
                ))}
              </ul>
            </div>
          )
        })}
        {nothingFound && <p className="px-3 py-2 text-sm text-white/60">No menu item matches “{query}”.</p>}
      </nav>

      {/* Setup card + collapse */}
      <div className={cx('relative shrink-0', collapsed ? 'px-3 py-3' : 'px-5 pt-2 pb-4')}>
        {!collapsed && steps.length > 0 && stepsDone < steps.length && (
          <Link to="/" className="mb-3 block rounded-xl bg-white/[0.09] p-4 ring-1 ring-white/10 transition-colors hover:bg-white/[0.13]">
            <div className="flex items-center justify-between gap-3">
              <p className="font-display text-sm font-bold text-white">System setup</p>
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-xs font-medium text-white tabular">
                {stepsDone}/{steps.length}
              </span>
            </div>
            <div className="mt-3 h-1.5 rounded-full bg-white/15">
              <div className="h-full rounded-full bg-brand-bright" style={{ width: `${(stepsDone / steps.length) * 100}%` }} />
            </div>
            <p className="mt-2.5 text-xs text-brand-pale/90">Finish setting up before billing starts →</p>
          </Link>
        )}
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cx(
              'flex h-10 items-center gap-2.5 rounded-xl text-sm text-white/65 hover:bg-white/[0.08] hover:text-white',
              collapsed ? 'w-full justify-center' : 'w-full px-3',
            )}
          >
            {collapsed ? <PanelLeftOpen className="size-[18px]" strokeWidth={1.75} /> : <PanelLeftClose className="size-[18px]" strokeWidth={1.75} />}
            {!collapsed && 'Collapse sidebar'}
          </button>
        )}
      </div>
    </div>
  )
}

function NavRow({ item, collapsed, badge }: { item: NavItem; collapsed: boolean; badge?: number }) {
  return (
    <li>
      <NavLink
        to={item.to}
        end={item.to === '/'}
        title={collapsed ? item.label : undefined}
        className={({ isActive }) =>
          cx(
            'relative flex h-11 items-center rounded-xl text-base transition-colors duration-150',
            collapsed ? 'justify-center' : 'gap-3 px-3',
            isActive ? 'bg-white font-medium text-accent-deep shadow-card' : 'text-white/80 hover:bg-white/[0.08] hover:text-white',
          )
        }
      >
        {({ isActive }) => (
          <>
            <item.icon className={cx('size-[19px] shrink-0', isActive && 'text-accent')} strokeWidth={1.75} aria-hidden />
            {collapsed ? <span className="sr-only">{item.label}</span> : <span className="flex-1 truncate">{item.label}</span>}
            {badge !== undefined &&
              (collapsed ? (
                <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-brand-bright" aria-label={`${badge} waiting`} />
              ) : (
                <span
                  className={cx('min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-bold tabular', isActive ? 'bg-accent text-white' : 'bg-white text-accent-deep')}
                  aria-label={`${badge} waiting`}
                >
                  {badge}
                </span>
              ))}
          </>
        )}
      </NavLink>
    </li>
  )
}

/* ───────────────────────────── Top bar ───────────────────────────── */

function TopBar({ onMenu, drawerOpen }: { onMenu: () => void; drawerOpen: boolean }) {
  const location = useLocation()
  const current = findCurrent(location.pathname)
  const { data } = useApi<{ period: Period }>('/academic/current')
  const today = new Date().toLocaleDateString('en-GB', { timeZone: 'Africa/Accra', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface">
      <div className="flex h-[4.5rem] items-center gap-3 px-4 sm:px-8">
        <button
          type="button"
          onClick={onMenu}
          className="-ml-1 flex size-10 shrink-0 items-center justify-center rounded-md text-accent-deep hover:bg-accent-soft lg:hidden"
          aria-label="Open menu"
          aria-expanded={drawerOpen}
        >
          <Menu className="size-[22px]" strokeWidth={1.75} />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1.5 text-base">
          <Link to="/" className="hidden shrink-0 text-ink-3 hover:text-accent sm:inline">
            Home
          </Link>
          {current?.section && (
            <>
              <ChevronRight className="hidden size-3.5 shrink-0 text-ink-3 sm:block" aria-hidden />
              <span className="hidden shrink-0 text-ink-3 sm:inline">{current.section}</span>
            </>
          )}
          {current && current.item.to !== '/' && <ChevronRight className="hidden size-3.5 shrink-0 text-ink-3 sm:block" aria-hidden />}
          {current && (
            <span aria-current="page" className={cx('truncate font-medium text-ink', current.item.to === '/' && 'sm:hidden')}>
              {current.item.label}
            </span>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="hidden text-right leading-tight md:block">
            <p className="text-base text-ink">{data?.period ? `${data.period.semester} ${data.period.year}` : 'No current period'}</p>
            <p className="text-xs text-ink-3">{today}</p>
          </div>
          <span className="mx-1 hidden h-8 w-px bg-line md:block" aria-hidden />
          <AccountMenu />
        </div>
      </div>
    </header>
  )
}

function AccountMenu() {
  const { user } = useAuth()
  const signOut = useSignOut()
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

  if (!user) return null
  const since = user.last_login_at
    ? new Date(user.last_login_at.replace(' ', 'T') + 'Z').toLocaleTimeString('en-GB', { timeZone: 'Africa/Accra', hour: '2-digit', minute: '2-digit' })
    : null

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cx('flex items-center gap-2.5 rounded-full py-1 pr-2.5 pl-1 transition-colors', open ? 'bg-surface-2' : 'hover:bg-surface-2')}
      >
        <Avatar name={user.full_name} />
        <span className="hidden text-left leading-tight md:block">
          <span className="block max-w-[11rem] truncate text-base font-medium text-ink">{user.full_name}</span>
          <span className="block text-xs text-ink-3">{user.role.name}</span>
        </span>
        <ChevronDown className={cx('size-4 text-ink-3 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-[19rem] overflow-hidden rounded-xl border border-line bg-surface shadow-float">
          <div className="relative overflow-hidden bg-accent-deep px-5 pt-5 pb-4 text-white">
            <NursingLamp mono className="pointer-events-none absolute -top-3 -right-6 w-36 text-white/[0.07]" />
            <div className="relative flex items-center gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-bright font-display text-md font-bold text-accent-deep ring-4 ring-white/10" aria-hidden>
                {initials(user.full_name)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display font-bold">{user.full_name}</p>
                <p className="truncate text-sm text-brand-pale">{user.email}</p>
              </div>
            </div>
            <div className="relative mt-3 flex items-center justify-between gap-3 text-xs">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-medium">{user.role.name}</span>
              {since && <span className="text-brand-pale/90">Signed in at {since}</span>}
            </div>
          </div>

          <div className="p-2">
            <Link role="menuitem" to="/account/password" className="flex items-start gap-3 rounded-lg px-3 py-2.5 hover:bg-surface-2">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent">
                <KeyRound className="size-4" strokeWidth={1.75} aria-hidden />
              </span>
              <span>
                <span className="block text-base font-medium text-ink">Change password</span>
                <span className="block text-sm text-ink-3">Choose a new private password</span>
              </span>
            </Link>
          </div>

          <div className="border-t border-line p-3">
            <button
              role="menuitem"
              type="button"
              onClick={signOut.run}
              disabled={signOut.busy}
              className="group flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-line-strong text-base font-medium text-ink-2 transition-colors hover:border-danger hover:bg-danger hover:text-white disabled:opacity-60"
            >
              <LogOut className="size-[18px] transition-transform group-hover:translate-x-0.5" strokeWidth={1.75} aria-hidden />
              {signOut.busy ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ───────────────────────────── helpers ───────────────────────────── */

function Avatar({ name }: { name: string }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent font-display text-sm font-bold text-white" aria-hidden>
      {initials(name)}
    </span>
  )
}

function initials(name: string): string {
  const parts = name.replace(/^(demo|mr|mrs|ms|dr|prof)\.?\s+/i, '').split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

/** The navigation entry (and its section) that matches the current path, longest match first. */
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

function useSignOut() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  return {
    busy,
    run: async () => {
      setBusy(true)
      try {
        await signOut()
      } finally {
        navigate('/sign-in?signed_out=1', { replace: true })
      }
    },
  }
}
