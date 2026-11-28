import { LogOut, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { navigation } from '../app/navigation'
import { useAuth } from '../auth/AuthProvider'
import { InstitutionMark } from '../components/InstitutionMark'
import { cx } from '../lib/cx'

export function AppShell() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()

  // Close the mobile drawer on navigation.
  useEffect(() => setDrawerOpen(false), [location.pathname])

  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawerOpen])

  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex min-h-14 items-center justify-between gap-3 border-b border-line bg-paper px-4 py-2 lg:hidden">
        <InstitutionMark className="min-w-0" />
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex size-9 items-center justify-center rounded-md text-ink-2 hover:bg-surface-2 hover:text-ink"
          aria-label="Open menu"
          aria-expanded={drawerOpen}
        >
          <Menu className="size-5" strokeWidth={1.5} />
        </button>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden border-r border-line bg-surface lg:block">
        <div className="sticky top-0 h-dvh">
          <Sidebar />
        </div>
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute inset-0 bg-ink/30" aria-label="Close menu" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[min(18rem,85vw)] bg-surface shadow-float">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="absolute top-3 right-3 flex size-9 items-center justify-center rounded-md text-ink-2 hover:bg-surface-2"
              aria-label="Close menu"
            >
              <X className="size-5" strokeWidth={1.5} />
            </button>
            <Sidebar inDrawer />
          </div>
        </div>
      )}

      <main id="main" className="min-w-0">
        <div className="mx-auto w-full max-w-[75rem] px-4 py-6 sm:px-8 sm:py-10">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

function Sidebar({ inDrawer = false }: { inDrawer?: boolean }) {
  const { user, can, signOut } = useAuth()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      navigate('/sign-in', { replace: true })
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className={cx('border-b border-line py-4 pl-4', inDrawer ? 'pr-14' : 'pr-4')}>
        <InstitutionMark />
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Main">
        {navigation.map((section, i) => {
          const items = section.items.filter((item) => can(...item.permissions))
          if (items.length === 0) return null
          return (
            <div key={i} className={cx(i > 0 && 'mt-6')}>
              {section.title && <p className="mb-1.5 px-2.5 text-xs font-medium text-ink-3">{section.title}</p>}
              <ul className="flex flex-col gap-0.5">
                {items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      className={({ isActive }) =>
                        cx(
                          'relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-base transition-colors duration-150',
                          isActive
                            ? 'bg-accent-soft font-medium text-accent before:absolute before:inset-y-2 before:-left-3 before:w-0.5 before:rounded-full before:bg-accent'
                            : 'text-ink-2 hover:bg-surface-2 hover:text-ink',
                        )
                      }
                    >
                      <item.icon className="size-4 shrink-0" strokeWidth={1.5} aria-hidden />
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </nav>

      {user && (
        <div className="border-t border-line px-4 py-3">
          <p className="truncate text-base font-medium text-ink">{user.full_name}</p>
          <p className="truncate text-sm text-ink-3">{user.role.name}</p>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="mt-2.5 -ml-1.5 flex h-8 items-center gap-2 rounded-md px-1.5 text-sm text-ink-2 hover:bg-surface-2 hover:text-ink disabled:opacity-55"
          >
            <LogOut className="size-4" strokeWidth={1.5} aria-hidden />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      )}
    </div>
  )
}
