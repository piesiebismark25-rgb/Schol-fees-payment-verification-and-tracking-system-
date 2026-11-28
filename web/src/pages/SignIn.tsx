import { ArrowRight, LockKeyhole, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { PasswordField, TextField } from '../components/ui/Field'
import { AuthLayout } from '../layouts/AuthLayout'
import { ApiError, type FieldErrors } from '../lib/api'

/** Only allow redirects back into this app (blocks "?next=https://evil"). */
function safeNext(next: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/'
}

export function SignIn() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [message, setMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrors({})
    setMessage(null)
    setSubmitting(true)
    try {
      const user = await signIn(identifier, password)
      navigate(user.must_change_password ? '/account/password' : safeNext(params.get('next')), { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors)
        if (Object.keys(err.fieldErrors).length === 0) setMessage(err.message)
      } else {
        setMessage('Sign-in failed. Please try again.')
      }
      setPassword('')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Sign in to your account"
      intro="Use the email address and password issued by the Accounts Office."
      footer={
        <>
          New staff member? The system administrator creates your account. Students sign in with their index number once
          student accounts are opened.
        </>
      }
    >
      {params.get('reset') === '1' && (
        <Alert tone="success" className="mb-5">
          Your password has been reset. Sign in with your new password.
        </Alert>
      )}
      {message && (
        <Alert tone="danger" className="mb-5">
          {message}
        </Alert>
      )}

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <TextField
          label="Email address"
          type="email"
          name="identifier"
          autoComplete="username"
          inputMode="email"
          placeholder="Your work email"
          icon={Mail}
          size="lg"
          autoFocus
          required
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          error={errors.identifier}
        />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          placeholder="Your password"
          icon={LockKeyhole}
          size="lg"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          aside={
            <Link to="/forgot-password" className="text-sm text-accent hover:underline">
              Forgot password?
            </Link>
          }
        />
        <Button type="submit" variant="primary" size="xl" loading={submitting} className="mt-1 w-full">
          {submitting ? 'Signing in…' : 'Sign in'}
          {!submitting && <ArrowRight className="size-4" strokeWidth={2} aria-hidden />}
        </Button>
      </form>
    </AuthLayout>
  )
}
