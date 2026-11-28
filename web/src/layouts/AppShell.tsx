import { LogOut, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { navigation } from '../app/navigation'
import { useAuth } from '../auth/AuthProvider'
import { Seal } from '../components/Seal'
import { cx } from '../lib/cx'

/**
 * Signed-in frame, matching the sign-in page: deep green sidebar carrying the crest,
 * white working area with a slim top bar (who is signed in, sign out).
 */
export function AppShell() {
  const { user } = useAuth()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()
  const signOut = useSignOut()

  useEffect(() => setDrawerOpen(false), [location.pathname])
  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawerOpen])

  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>

      <aside className="hidden bg-accent-deep lg:block">
        <div className="sticky top-0 flex h-dvh flex-col">
          <Sidebar />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface px-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="-ml-1 flex size-10 shrink-0 items-center justify-center text-accent hover:bg-accent-soft lg:hidden"
              aria-label="Open menu"
              aria-expanded={drawerOpen}
            >
              <Menu className="size-6" strokeWidth={1.75} />
            </button>
            <Seal size="sm" className="ring-0 lg:hidden" />
            <p className="truncate font-display text-sm font-bold text-accent-deep uppercase lg:hidden">Accounts Office</p>
          </div>
          {user && (
            <div className="flex items-center gap-4">
              <div className="hidden text-right leading-tight sm:block">
                <p className="text-base font-medium text-ink">{user.full_name}</p>
                <p className="text-sm text-ink-3">{user.role.name}</p>
              </div>
              <span className="flex size-9 items-center justify-center rounded-full bg-accent-soft font-display text-sm font-bold text-accent" aria-hidden>
                {initials(user.full_name)}
              </span>
              <button
                type="button"
                onClick={signOut.run}
                disabled={signOut.busy}
                className="hidden h-9 items-center gap-2 border border-line-strong px-3 text-sm font-medium text-ink-2 hover:border-accent hover:text-accent disabled:opacity-60 sm:flex"
              >
                <LogOut className="size-4" strokeWidth={1.75} aria-hidden />
                {signOut.busy ? 'Signing out…' : 'Sign out'}
              </button>
            </div>
          )}
        </header>

        <main id="main" className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[78rem] px-4 py-6 sm:px-8 sm:py-9">
            <Outlet />
          </div>
        </main>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute inset-0 bg-ink/45" aria-label="Close menu" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[min(17.5rem,86vw)] flex-col bg-accent-deep shadow-float">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="absolute top-3 right-3 z-10 flex size-9 items-center justify-center text-white/80 hover:bg-white/10 hover:text-white"
            >
              <X className="size-5" strokeWidth={1.75} />
            </button>
            <Sidebar onSignOut={signOut.run} signingOut={signOut.busy} />
          </div>
        </div>
      )}
    </div>
  )
}

function initials(name: string): string {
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
        navigate('/sign-in', { replace: true })
      }
    },
  }
}

function Sidebar({ onSignOut, signingOut }: { onSignOut?: () => void; signingOut?: boolean }) {
  const { can, institution } = useAuth()
  return (
    <>
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5 pr-12 lg:pr-5">
        <Seal size="md" />
        <div className="min-w-0">
          <p className="line-clamp-3 font-display text-xs leading-snug font-bold text-white uppercase">{institution.name}</p>
          <p className="mt-1 text-xs text-brand-pale">Accounts Office</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Main">
        {navigation.map((section, i) => {
          const items = section.items.filter((item) => can(...item.permissions))
          if (items.length === 0) return null
          return (
            <div key={i} className={cx(i > 0 && 'mt-6')}>
              {section.title && (
                <p className="mb-2 px-3 font-display text-[0.6875rem] font-bold tracking-[0.12em] text-brand-pale/70 uppercase">{section.title}</p>
              )}
              <ul className="flex flex-col gap-0.5">
                {items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      className={({ isActive }) =>
                        cx(
                          'flex h-10 items-center gap-3 border-l-[3px] px-3 text-base transition-colors duration-150',
                          isActive
                            ? 'border-brand-bright bg-white font-medium text-accent-deep'
                            : 'border-transparent text-white/80 hover:bg-white/10 hover:text-white',
                        )
                      }
                    >
                      <item.icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </nav>

      {onSignOut && (
        <button
          type="button"
          onClick={onSignOut}
          disabled={signingOut}
          className="flex h-12 items-center gap-2 border-t border-white/10 px-5 text-base font-medium text-white hover:bg-white/10"
        >
          <LogOut className="size-4" strokeWidth={1.75} aria-hidden />
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      )}
      {institution.motto && !onSignOut && (
        <p className="border-t border-white/10 px-5 py-4 text-[0.6875rem] tracking-[0.14em] text-brand-pale/60 uppercase">{institution.motto}</p>
      )}
    </>
  )
}
