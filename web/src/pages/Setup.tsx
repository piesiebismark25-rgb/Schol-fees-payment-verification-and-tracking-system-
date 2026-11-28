import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { PasswordField, TextField } from '../components/ui/Field'
import { AuthLayout } from '../layouts/AuthLayout'
import { ApiError, api, type FieldErrors } from '../lib/api'
import { cx } from '../lib/cx'
import { PASSWORD_HINT } from './passwordRules'

interface SetupStatus {
  setup_enabled: boolean
  pending_migrations: number | null
  has_users: boolean
}

/**
 * First-run installer (InfinityFree has no command line).
 * 1. Prepare the database (run migrations)  2. Create the first administrator.
 */
export function Setup() {
  const [status, setStatus] = useState<SetupStatus | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [done, setDone] = useState(false)
  const [admin, setAdmin] = useState({ full_name: '', email: '', password: '' })

  const load = useCallback(() => {
    api
      .get<SetupStatus>('/setup/status')
      .then(setStatus)
      .catch((e: Error) => setLoadError(e.message))
  }, [])

  useEffect(load, [load])

  const fail = (err: unknown) => {
    if (err instanceof ApiError) {
      setErrors(err.fieldErrors)
      if (Object.keys(err.fieldErrors).length === 0) setError(err.message)
    } else {
      setError('The request failed. Please try again.')
    }
  }

  const migrate = async () => {
    setBusy(true)
    setError(null)
    try {
      await api.post('/setup/migrate', {}, { 'X-Setup-Token': token.trim() })
      load()
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const createAdmin = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setErrors({})
    try {
      await api.post('/setup/admin', admin, { 'X-Setup-Token': token.trim() })
      setDone(true)
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const signInLink = (
    <Link to="/sign-in" className="text-accent hover:underline">
      Go to sign in
    </Link>
  )

  if (loadError) {
    return (
      <AuthLayout title="System setup">
        <Alert tone="danger" title="Cannot reach the server">
          {loadError}
        </Alert>
      </AuthLayout>
    )
  }
  if (!status) {
    return (
      <AuthLayout title="System setup">
        <p className="text-ink-2">Checking the installation…</p>
      </AuthLayout>
    )
  }
  if (done || (status.has_users && status.pending_migrations === 0)) {
    return (
      <AuthLayout title="Setup complete" footer={signInLink}>
        <Alert tone="success" title={done ? 'Administrator account created' : 'The system is already set up'}>
          Remove the <code className="tabular">SETUP_TOKEN</code> value from the server's <code>api/.env</code> file so this page
          stops accepting changes.
        </Alert>
      </AuthLayout>
    )
  }
  if (!status.setup_enabled) {
    return (
      <AuthLayout title="System setup" footer={signInLink}>
        <Alert tone="warn" title="Setup is switched off">
          Add a <code>SETUP_TOKEN</code> (at least 32 characters) to the server's <code>api/.env</code> file, then reload this
          page.
        </Alert>
      </AuthLayout>
    )
  }

  const needsMigration = (status.pending_migrations ?? 1) > 0

  return (
    <AuthLayout
      title="System setup"
      intro="Prepare the database and create the first administrator. You need the setup token from the server's configuration file."
    >
      {error && (
        <Alert tone="danger" className="mb-5">
          {error}
        </Alert>
      )}

      <TextField
        label="Setup token"
        type="password"
        autoComplete="off"
        value={token}
        onChange={(e) => setToken(e.target.value)}
        hint="The SETUP_TOKEN value from api/.env"
      />

      <ol className="mt-8 flex flex-col">
        <Step number={1} title="Prepare the database" state={needsMigration ? 'current' : 'done'}>
          {needsMigration ? (
            <>
              <p className="text-ink-2">
                {status.pending_migrations === null
                  ? 'The database has not been prepared yet.'
                  : `${status.pending_migrations} update${status.pending_migrations === 1 ? '' : 's'} to apply.`}
              </p>
              <Button variant="primary" className="mt-3" loading={busy} disabled={token.trim().length < 32} onClick={migrate}>
                Prepare database
              </Button>
            </>
          ) : (
            <p className="text-ink-2">The database is up to date.</p>
          )}
        </Step>

        <Step number={2} title="Create the administrator" state={needsMigration ? 'waiting' : 'current'} last>
          {!needsMigration && (
            <form onSubmit={createAdmin} noValidate className="mt-3 flex flex-col gap-4">
              <TextField
                label="Full name"
                autoComplete="name"
                value={admin.full_name}
                onChange={(e) => setAdmin({ ...admin, full_name: e.target.value })}
                error={errors.full_name}
              />
              <TextField
                label="Email address"
                type="email"
                autoComplete="email"
                value={admin.email}
                onChange={(e) => setAdmin({ ...admin, email: e.target.value })}
                error={errors.email}
              />
              <PasswordField
                label="Password"
                autoComplete="new-password"
                value={admin.password}
                onChange={(e) => setAdmin({ ...admin, password: e.target.value })}
                hint={PASSWORD_HINT}
                error={errors.password}
              />
              <Button type="submit" variant="primary" loading={busy} disabled={token.trim().length < 32}>
                Create administrator
              </Button>
            </form>
          )}
        </Step>
      </ol>
    </AuthLayout>
  )
}

function Step({
  number,
  title,
  state,
  last = false,
  children,
}: {
  number: number
  title: string
  state: 'done' | 'current' | 'waiting'
  last?: boolean
  children?: ReactNode
}) {
  return (
    <li className="grid grid-cols-[2rem_1fr] gap-x-3">
      <div className="flex flex-col items-center">
        <span
          className={cx(
            'flex size-7 items-center justify-center rounded-full border text-sm font-medium tabular',
            state === 'done' && 'border-success bg-success-soft text-success',
            state === 'current' && 'border-accent bg-accent text-accent-ink',
            state === 'waiting' && 'border-line-strong text-ink-3',
          )}
        >
          {state === 'done' ? '✓' : number}
        </span>
        {!last && <span className="my-1 w-px flex-1 bg-line" />}
      </div>
      <div className={cx('pt-0.5', !last && 'pb-7')}>
        <p className={cx('font-medium', state === 'waiting' ? 'text-ink-3' : 'text-ink')}>{title}</p>
        <div className="mt-1">{children}</div>
      </div>
    </li>
  )
}
