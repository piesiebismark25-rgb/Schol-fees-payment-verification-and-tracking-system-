import { ArrowRight } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { Alert } from '../components/ui/Alert'
import { FloatingField } from '../components/ui/FloatingField'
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
    <AuthLayout title="Sign in" subtitle="School fees portal of the Accounts Office.">

      {params.get('signed_out') === '1' && !message && (
        <Alert tone="success" className="mb-5">
          You have signed out.
        </Alert>
      )}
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

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        <FloatingField
          label="Email address"
          type="email"
          name="identifier"
          autoComplete="username"
          inputMode="email"
          autoFocus
          required
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          error={errors.identifier}
        />
        <FloatingField
          label="Password"
          password
          name="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          below={
            <Link to="/forgot-password" className="ml-auto shrink-0 text-sm font-medium text-accent hover:underline">
              Forgot password?
            </Link>
          }
        />
        <button
          type="submit"
          disabled={submitting}
          className="group mt-3 flex h-[3.25rem] w-full items-center justify-center gap-2 rounded-full bg-accent text-md font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-70"
        >
          {submitting ? 'Signing in…' : 'Sign in'}
          {!submitting && (
            <ArrowRight className="size-[18px] transition-transform duration-150 ease-out group-hover:translate-x-1" strokeWidth={2} aria-hidden />
          )}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-3">
        Accounts are issued by the Accounts Office. Students sign in with their index number once student access opens.
      </p>
    </AuthLayout>
  )
}
