import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { FullPageStatus } from '../components/ui/FullPageStatus'
import { useAuth } from './AuthProvider'

/** Signed-in users only. Sends a pending password change to the change-password page first. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, status } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <FullPageStatus label="Checking your session" />
  if (!user) {
    const next = location.pathname + location.search
    return <Navigate to={`/sign-in${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`} replace />
  }
  if (user.must_change_password && location.pathname !== '/account/password') {
    return <Navigate to="/account/password" replace />
  }
  return children
}

/** Hides a route unless the user holds every listed permission (the API enforces this too). */
export function RequirePermission({ permissions, children }: { permissions: string[]; children: ReactNode }) {
  const { can } = useAuth()
  if (!can(...permissions)) return <Navigate to="/forbidden" replace />
  return children
}

/** Sign-in and recovery pages: signed-in users go straight to the app. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { user, status } = useAuth()
  if (status === 'loading') return <FullPageStatus label="Loading" />
  if (user) return <Navigate to="/" replace />
  return children
}
