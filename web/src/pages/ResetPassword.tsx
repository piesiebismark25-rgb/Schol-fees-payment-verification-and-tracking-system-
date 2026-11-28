import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { PasswordField } from '../components/ui/Field'
import { AuthLayout } from '../layouts/AuthLayout'
import { ApiError, api, type FieldErrors } from '../lib/api'
import { PASSWORD_HINT } from './passwordRules'

export function ResetPassword() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const validToken = /^[a-f0-9]{64}$/.test(token)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password !== confirm) {
      setErrors({ confirm: 'The two passwords do not match.' })
      return
    }
    setErrors({})
    setSubmitting(true)
    try {
      await api.post('/auth/reset-password', { token, new_password: password })
      navigate('/sign-in?reset=1', { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors)
        if (Object.keys(err.fieldErrors).length === 0) setError(err.message)
      } else {
        setError('Your password could not be reset. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (!validToken) {
    return (
      <AuthLayout
        title="Link not valid"
        footer={
          <Link to="/forgot-password" className="text-accent hover:underline">
            Request a new reset link
          </Link>
        }
      >
        <Alert tone="warn">
          This reset link is incomplete. Copy the whole link you were given, or ask the administrator for a new one.
        </Alert>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Choose a new password" intro="This link works once and expires 24 hours after it was issued.">
      {error && (
        <Alert tone="danger" className="mb-5">
          {error}
        </Alert>
      )}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <PasswordField
          label="New password"
          autoComplete="new-password"
          autoFocus
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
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
        <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
          Set new password
        </Button>
      </form>
    </AuthLayout>
  )
}
