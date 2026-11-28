import { ChevronDown, ChevronRight, KeyRound, LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { navigation, type NavItem } from '../app/navigation'
import { useAuth } from '../auth/AuthProvider'
import { NursingLamp } from '../components/NursingLamp'
import { Seal } from '../components/Seal'
import { cx } from '../lib/cx'
import { useApi } from '../lib/useApi'

type Period = { year: string; semester: string; days_left: number } | null

const COLLAPSE_KEY = 'kntc.sidebar.collapsed'

/**
 * Signed-in frame. Deep green sidebar (collapsible to icons, remembered per browser) with the crest,
 * rounded navigation and the signed-in account; white sticky top bar with breadcrumb + page title,
 * the current academic period, today's date and an account menu.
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

      {/* Desktop sidebar */}
      <aside
        className={cx(
          'fixed inset-y-0 left-0 z-30 hidden bg-accent-deep transition-[width] duration-200 ease-out lg:block',
          collapsed ? 'w-[5.25rem]' : 'w-[19.5rem]',
        )}
      >
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      </aside>

      {/* Mobile drawer */}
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
  const { can, institution, user } = useAuth()
  const signOut = useSignOut()

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      {/* Signature: the crest's lamp, as a faint watermark */}
      <NursingLamp mono className="pointer-events-none absolute -bottom-6 -left-10 w-64 text-white/[0.05]" />

      {/* Identity */}
      <div className={cx('flex h-[4.5rem] shrink-0 items-center gap-3 border-b border-white/10', collapsed ? 'justify-center px-2' : 'px-5 pr-12 lg:pr-5')}>
        <Seal size="sm" />
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <p className="font-display text-md font-bold tracking-wide text-white">{institution.short_name || 'KNTC'}</p>
            <p className="truncate text-xs text-brand-pale">Accounts Office</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className={cx('relative flex-1 overflow-y-auto py-5', collapsed ? 'px-3' : 'px-4')} aria-label="Main">
        {navigation.map((section, i) => {
          const items = section.items.filter((item) => can(...item.permissions))
          if (items.length === 0) return null
          return (
            <div key={i} className={cx(i > 0 && 'mt-6')}>
              {section.title &&
                (collapsed ? (
                  <div className="mx-auto mb-3 h-px w-8 bg-white/15" aria-hidden />
                ) : (
                  <p className="mb-2 px-3 text-[0.6875rem] font-semibold tracking-[0.14em] text-brand-pale/60 uppercase">{section.title}</p>
                ))}
              <ul className="flex flex-col gap-1">
                {items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cx(
                          'group relative flex h-11 items-center rounded-lg text-base transition-colors duration-150',
                          collapsed ? 'justify-center' : 'gap-3 px-3',
                          isActive ? 'bg-white font-medium text-accent-deep shadow-card' : 'text-white/75 hover:bg-white/[0.08] hover:text-white',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && !collapsed && <span className="absolute top-2.5 bottom-2.5 -left-4 w-1 rounded-r-full bg-brand-bright" aria-hidden />}
                          <span
                            className={cx(
                              'flex size-8 shrink-0 items-center justify-center rounded-md transition-colors',
                              isActive ? 'bg-accent-soft text-accent' : 'text-current',
                            )}
                          >
                            <item.icon className="size-[18px]" strokeWidth={1.75} aria-hidden />
                          </span>
                          {!collapsed && <span className="truncate">{item.label}</span>}
                          {collapsed && <span className="sr-only">{item.label}</span>}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </nav>

      {/* Account + collapse */}
      <div className={cx('relative shrink-0 border-t border-white/10', collapsed ? 'px-3 py-3' : 'px-4 py-4')}>
        {user && !collapsed && (
          <div className="flex items-center gap-3 rounded-lg bg-white/[0.06] p-2.5">
            <Avatar name={user.full_name} tone="onDark" />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-base font-medium text-white">{user.full_name}</p>
              <p className="truncate text-xs text-brand-pale/80">{user.role.name}</p>
            </div>
            <button
              type="button"
              onClick={signOut.run}
              disabled={signOut.busy}
              title="Sign out"
              aria-label="Sign out"
              className="flex size-8 shrink-0 items-center justify-center rounded-md text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-50"
            >
              <LogOut className="size-4" strokeWidth={1.75} />
            </button>
          </div>
        )}
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cx(
              'flex h-9 items-center gap-2 rounded-md text-sm text-white/60 hover:bg-white/[0.08] hover:text-white',
              collapsed ? 'w-full justify-center' : 'mt-2 w-full px-3',
            )}
          >
            {collapsed ? <PanelLeftOpen className="size-[18px]" strokeWidth={1.75} /> : <PanelLeftClose className="size-[18px]" strokeWidth={1.75} />}
            {!collapsed && 'Collapse'}
          </button>
        )}
      </div>
    </div>
  )
}

/* ───────────────────────────── Top bar ───────────────────────────── */

function TopBar({ onMenu, drawerOpen }: { onMenu: () => void; drawerOpen: boolean }) {
  const location = useLocation()
  const current = findCurrent(location.pathname)
  const { data } = useApi<{ period: Period }>('/academic/current')
  const today = new Date().toLocaleDateString('en-GB', { timeZone: 'Africa/Accra', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/95 supports-[backdrop-filter]:bg-surface/85 supports-[backdrop-filter]:backdrop-blur-sm">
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
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2.5 rounded-full py-1 pr-2 pl-1 hover:bg-surface-2"
      >
        <Avatar name={user.full_name} />
        <span className="hidden text-left leading-tight md:block">
          <span className="block max-w-[11rem] truncate text-base font-medium text-ink">{user.full_name}</span>
          <span className="block text-xs text-ink-3">{user.role.name}</span>
        </span>
        <ChevronDown className={cx('size-4 text-ink-3 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-64 overflow-hidden rounded-lg border border-line bg-surface shadow-float">
          <div className="border-b border-line px-4 py-3">
            <p className="truncate font-medium text-ink">{user.full_name}</p>
            <p className="truncate text-sm text-ink-3">{user.email}</p>
            <span className="mt-2 inline-flex rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">{user.role.name}</span>
          </div>
          <div className="p-1.5">
            <Link role="menuitem" to="/account/password" className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-base text-ink hover:bg-surface-2">
              <KeyRound className="size-4 text-ink-3" strokeWidth={1.75} aria-hidden />
              Change password
            </Link>
            <button
              role="menuitem"
              type="button"
              onClick={signOut.run}
              disabled={signOut.busy}
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-base text-danger hover:bg-danger-soft disabled:opacity-60"
            >
              <LogOut className="size-4" strokeWidth={1.75} aria-hidden />
              {signOut.busy ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ───────────────────────────── helpers ───────────────────────────── */

function Avatar({ name, tone = 'onLight' }: { name: string; tone?: 'onLight' | 'onDark' }) {
  return (
    <span
      className={cx(
        'flex size-9 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold',
        tone === 'onDark' ? 'bg-brand-bright text-accent-deep' : 'bg-accent text-white',
      )}
      aria-hidden
    >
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
        navigate('/sign-in', { replace: true })
      }
    },
  }
}
