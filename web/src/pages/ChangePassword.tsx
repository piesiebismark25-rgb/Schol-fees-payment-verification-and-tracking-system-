import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import type { User } from '../auth/types'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { PasswordField } from '../components/ui/Field'
import { PageHeader } from '../components/ui/PageHeader'
import { ApiError, api, type FieldErrors } from '../lib/api'
import { formatDateTime } from '../lib/format'
import { PASSWORD_HINT } from './passwordRules'

export function ChangePassword() {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const forced = !!user?.must_change_password

  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSaved(false)
    if (next !== confirm) {
      setErrors({ confirm: 'The two passwords do not match.' })
      return
    }
    setErrors({})
    setSubmitting(true)
    try {
      const res = await api.post<{ user: User }>('/auth/change-password', { current_password: current, new_password: next })
      setUser(res.user)
      setCurrent('')
      setNext('')
      setConfirm('')
      if (forced) {
        navigate('/', { replace: true })
      } else {
        setSaved(true)
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors)
        if (Object.keys(err.fieldErrors).length === 0) setError(err.message)
      } else {
        setError('Your password could not be changed. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-[40rem]">
      <PageHeader
        title={forced ? 'Set your own password' : 'Password'}
        description={
          forced
            ? 'You signed in with a temporary password. Choose a private password before continuing.'
            : 'Change the password you use to sign in. You stay signed in on this device.'
        }
      />

      <div className="mt-8 flex flex-col gap-5">
        {saved && <Alert tone="success">Password changed.</Alert>}
        {error && <Alert tone="danger">{error}</Alert>}

        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
          <PasswordField
            label={forced ? 'Temporary password' : 'Current password'}
            autoComplete="current-password"
            required
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            error={errors.current_password}
          />
          <PasswordField
            label="New password"
            autoComplete="new-password"
            required
            value={next}
            onChange={(e) => setNext(e.target.value)}
            hint={PASSWORD_HINT}
            error={errors.new_password}
          />
          <PasswordField
            label="Confirm new password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            error={errors.confirm}
          />
          <div className="flex items-center gap-4 border-t border-line pt-5">
            <Button type="submit" variant="primary" loading={submitting}>
              Change password
            </Button>
            {user?.last_login_at && !forced && (
              <p className="text-sm text-ink-3">Last sign-in {formatDateTime(user.last_login_at)}</p>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
