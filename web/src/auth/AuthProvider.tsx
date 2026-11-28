import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError, api, onUnauthorized } from '../lib/api'
import type { Institution, Permission, User } from './types'

interface AuthState {
  user: User | null
  institution: Institution
  status: 'loading' | 'ready'
  signIn: (identifier: string, password: string) => Promise<User>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
  setUser: (user: User) => void
  can: (...permissions: Permission[]) => boolean
}

const fallbackInstitution: Institution = { name: 'Accounts Office', short_name: '', logo_path: '/crest.png', motto: '', phone: '', email: '' }

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [institution, setInstitution] = useState<Institution>(fallbackInstitution)
  const [status, setStatus] = useState<'loading' | 'ready'>('loading')

  const refresh = useCallback(async () => {
    try {
      const res = await api.get<{ user: User }>('/auth/me')
      setUser(res.user)
    } catch (err) {
      if (!(err instanceof ApiError) || err.status !== 401) console.error(err)
      setUser(null)
    }
  }, [])

  useEffect(() => {
    Promise.all([
      refresh(),
      api
        .get<{ institution: Institution }>('/institution')
        .then((res) => setInstitution(res.institution))
        .catch(() => undefined),
    ]).finally(() => setStatus('ready'))
  }, [refresh])

  // Any 401 from the API (expired session, deactivated account) signs the user out locally.
  useEffect(() => onUnauthorized(() => setUser(null)), [])

  useEffect(() => {
    document.title = institution.short_name ? `${institution.short_name} Fees Office` : institution.name
  }, [institution])

  const value = useMemo<AuthState>(
    () => ({
      user,
      institution,
      status,
      refresh,
      setUser,
      signIn: async (identifier, password) => {
        const res = await api.post<{ user: User }>('/auth/login', { identifier, password })
        setUser(res.user)
        return res.user
      },
      signOut: async () => {
        try {
          await api.post('/auth/logout')
        } finally {
          setUser(null)
        }
      },
      can: (...permissions) => !!user && permissions.every((p) => user.permissions.includes(p)),
    }),
    [user, institution, status, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
