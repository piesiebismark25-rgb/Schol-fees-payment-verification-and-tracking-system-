import { ChevronsUpDown, KeyRound, LogOut, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { navigation, type NavItem } from '../app/navigation'
import { useAuth } from '../auth/AuthProvider'
import { NursingLamp } from '../components/NursingLamp'
import { Seal } from '../components/Seal'
import { cx } from '../lib/cx'
import type { Overview } from '../lib/dashboard'
import { useApi } from '../lib/useApi'
import { Topbar } from './Topbar'

/**
 * Signed-in frame: solid green sidebar (unchanged) + sticky 64px Topbar + content.
 * Sidebar: crest + name, search pill, roomy menu with count circles, and the account pill at the
 * bottom (opens Change password / Sign out). Pages start directly with their own header.
 */
export function AppShell() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()

  useEffect(() => setDrawerOpen(false), [location.pathname])

  // "/" focuses the menu search (listed under Help › Keyboard shortcuts).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable))) return
      const input = document.querySelector<HTMLInputElement>('aside input[aria-label="Search the menu"]')
      if (input && input.offsetParent !== null) {
        e.preventDefault()
        input.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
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
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[18.5rem] bg-accent-deep lg:block">
        <Sidebar />
      </aside>

      {/* Phones and tablets: the sidebar opens as a drawer from the top bar's menu button */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute inset-0 bg-ink/45" aria-label="Close menu" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[min(18.5rem,88vw)] bg-accent-deep shadow-float">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="absolute top-5 right-4 z-10 flex size-9 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
            >
              <X className="size-5" strokeWidth={1.75} />
            </button>
            <Sidebar />
          </div>
        </div>
      )}

      <div className="min-w-0 lg:pl-[18.5rem]">
        <Topbar onMenu={() => setDrawerOpen(true)} menuOpen={drawerOpen} />
        <main id="main">
          <div className="mx-auto w-full max-w-[100rem] px-4 py-6 sm:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

/* ───────────────────────────── Sidebar ───────────────────────────── */

function Sidebar() {
  const { can, institution } = useAuth()
  const [query, setQuery] = useState('')
  const { data } = useApi<Overview>(can('dashboard.view') ? '/dashboard/overview' : null)

  // Count circles, from real data only.
  const badges: Record<string, number | undefined> = {
    '/admin/users': data?.staff?.pending_reset_requests || undefined,
  }

  const q = query.trim().toLowerCase()
  const items = navigation.flatMap((s) => s.items).filter((item) => can(...item.permissions) && (!q || item.label.toLowerCase().includes(q)))

  return (
    <div className="relative flex h-full flex-col overflow-hidden px-5 pt-6 pb-5">
      <NursingLamp mono className="pointer-events-none absolute -bottom-10 -left-14 w-80 text-white/[0.04]" />

      {/* Logo */}
      <Link to="/" className="relative flex items-center gap-3 px-2">
        <Seal size="sm" />
        <span className="leading-tight">
          <span className="block font-display text-lg font-bold text-white">{institution.short_name || 'KNTC'}</span>
          <span className="block text-xs text-brand-pale/80">Accounts Office</span>
        </span>
      </Link>

      {/* Search pill */}
      <div className="relative mt-7">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-white/70" strokeWidth={1.75} aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search"
          aria-label="Search the menu"
          className="h-12 w-full rounded-full border border-white/15 bg-white/[0.12] pr-4 pl-11 text-md text-white placeholder:text-white/70 focus:border-white/40 focus:bg-white/[0.18] focus:outline-none"
        />
      </div>

      {/* Menu */}
      <nav className="relative mt-6 flex-1 overflow-y-auto" aria-label="Main">
        <ul className="flex flex-col gap-1.5">
          {items.map((item) => (
            <NavRow key={item.to} item={item} badge={badges[item.to]} />
          ))}
        </ul>
        {q && items.length === 0 && <p className="px-4 py-3 text-sm text-white/65">Nothing matches “{query}”.</p>}
      </nav>

      <AccountPill />
    </div>
  )
}

function NavRow({ item, badge }: { item: NavItem; badge?: number }) {
  return (
    <li>
      <NavLink
        to={item.to}
        end={item.to === '/'}
        className={({ isActive }) =>
          cx(
            'flex h-12 items-center gap-3.5 rounded-2xl px-4 text-md transition-colors duration-150',
            isActive ? 'bg-white font-semibold text-accent-deep shadow-card' : 'text-white/85 hover:bg-white/[0.08] hover:text-white',
          )
        }
      >
        {({ isActive }) => (
          <>
            <item.icon className={cx('size-5 shrink-0', isActive ? 'text-accent' : 'text-white/80')} strokeWidth={1.75} aria-hidden />
            <span className="flex-1 truncate">{item.label}</span>
            {badge !== undefined && (
              <span
                className={cx(
                  'flex size-7 items-center justify-center rounded-full text-xs font-bold tabular',
                  isActive ? 'bg-accent text-white' : 'bg-white text-accent-deep',
                )}
                aria-label={`${badge} waiting`}
              >
                {badge}
              </span>
            )}
          </>
        )}
      </NavLink>
    </li>
  )
}

/* ───────────────────── Account pill (bottom of sidebar) ───────────────────── */

function AccountPill() {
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
    <div ref={ref} className="relative mt-4">
      {open && (
        <div role="menu" className="absolute right-0 bottom-full left-0 mb-3 overflow-hidden rounded-2xl bg-surface shadow-float">
          <div className="border-b border-line px-4 py-3.5">
            <p className="truncate font-medium text-ink">{user.full_name}</p>
            <p className="truncate text-sm text-ink-3">{user.email}</p>
          </div>
          <div className="p-2">
            <Link role="menuitem" to="/account/password" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-base text-ink hover:bg-surface-2">
              <KeyRound className="size-[18px] text-accent" strokeWidth={1.75} aria-hidden />
              Change password
            </Link>
            <button
              role="menuitem"
              type="button"
              onClick={signOut.run}
              disabled={signOut.busy}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-base font-medium text-danger hover:bg-danger-soft disabled:opacity-60"
            >
              <LogOut className="size-[18px]" strokeWidth={1.75} aria-hidden />
              {signOut.busy ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cx(
          'flex h-14 w-full items-center gap-3 rounded-2xl px-3 text-left transition-colors',
          open ? 'bg-white/[0.2]' : 'bg-white/[0.12] hover:bg-white/[0.17]',
        )}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-bright font-display text-sm font-bold text-accent-deep" aria-hidden>
          {initials(user.full_name)}
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-base font-medium text-white">{user.full_name}</span>
          <span className="block truncate text-xs text-brand-pale/80">{user.role.name}</span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-white/70" strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  )
}

/* ───────────────────────────── helpers ───────────────────────────── */

export function initials(name: string): string {
  const parts = name.replace(/^(demo|mr|mrs|ms|dr|prof)\.?\s+/i, '').split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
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
