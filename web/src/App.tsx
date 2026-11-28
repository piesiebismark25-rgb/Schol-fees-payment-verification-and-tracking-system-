import { useEffect, useState, type ReactNode } from 'react'
import { apiGet } from './lib/api'

type Health = {
  success: boolean
  status: string
  environment: string
  database: { connected: boolean }
  time: string
}

// Phase 0 placeholder: confirms the frontend, API and database are wired together.
// Replaced by the login page and app shell in Phase 1.
export default function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    apiGet<Health>('/health')
      .then(setHealth)
      .catch((e: Error) => setError(e.message))
  }, [])

  const ok = health?.database.connected === true

  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <img src="/logo.png" alt="" className="h-14 w-auto" />
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">Fees Office — system check</h1>
      <p className="mt-2 text-sm text-stone-600">
        The new system is being built in phases. This page only confirms the
        connection between the web app, the API and the database.
      </p>

      <dl className="mt-8 divide-y divide-stone-200 border-y border-stone-200 text-sm">
        <Row label="API">{error ? `Unreachable: ${error}` : health ? 'Reachable' : 'Checking…'}</Row>
        <Row label="Database">{health ? (ok ? 'Connected' : 'Not connected') : '—'}</Row>
        <Row label="Environment">{health?.environment ?? '—'}</Row>
      </dl>
    </main>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between py-3">
      <dt className="text-stone-500">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  )
}
