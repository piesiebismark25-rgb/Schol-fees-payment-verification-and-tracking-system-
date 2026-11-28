import { ArrowLeft } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { TextField } from '../components/ui/Field'
import { AuthLayout } from '../layouts/AuthLayout'
import { ApiError, api, type FieldErrors } from '../lib/api'

export function ForgotPassword() {
  const [identifier, setIdentifier] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrors({})
    setError(null)
    setSubmitting(true)
    try {
      const res = await api.post<{ message: string }>('/auth/forgot-password', { identifier })
      setSent(res.message)
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors)
        if (Object.keys(err.fieldErrors).length === 0) setError(err.message)
      } else {
        setError('The request could not be sent. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const back = (
    <Link to="/sign-in" className="inline-flex items-center gap-1.5 text-accent hover:underline">
      <ArrowLeft className="size-4" strokeWidth={1.5} aria-hidden />
      Back to sign in
    </Link>
  )

  if (sent) {
    return (
      <AuthLayout title="Request received" footer={back}>
        <Alert tone="success">{sent}</Alert>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Reset your password"
      intro="Enter the email address on your account. The system administrator will be notified and will give you a one-time reset link."
      footer={back}
    >
      {error && (
        <Alert tone="danger" className="mb-5">
          {error}
        </Alert>
      )}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <TextField
          label="Email address"
          type="email"
          autoComplete="username"
          autoFocus
          required
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          error={errors.identifier}
        />
        <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
          Request a reset link
        </Button>
      </form>
    </AuthLayout>
  )
}
