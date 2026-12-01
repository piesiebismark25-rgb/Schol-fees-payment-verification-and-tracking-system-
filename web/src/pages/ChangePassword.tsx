import { Check, KeyRound, LogOut, MessageSquareWarning, Sparkles, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import type { User } from '../auth/types'
import { Alert } from '../components/ui/Alert'
import { Avatar } from '../components/ui/Avatar'
import { Banner } from '../components/ui/Banner'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { PasswordField } from '../components/ui/Field'
import { PageHeader } from '../components/ui/PageHeader'
import { ApiError, api, type FieldErrors } from '../lib/api'
import { cx } from '../lib/cx'
import { formatDateTime } from '../lib/format'

/** Mirrors api/src/Auth/Password.php; the server stays the authority (common passwords, name checks). */
function rules(next: string, confirm: string) {
  return [
    { label: 'At least 10 characters', ok: next.length >= 10 },
    { label: 'Letters and numbers', ok: /[A-Za-z]/.test(next) && /\d/.test(next) },
    { label: 'Both entries match', ok: next.length > 0 && next === confirm },
  ]
}

/** Rough guide only: length and variety. */
function strength(p: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  if (!p) return { score: 0, label: '' }
  let s = 0
  if (p.length >= 10) s++
  if (p.length >= 14) s++
  if (/[A-Za-z]/.test(p) && /\d/.test(p)) s++
  if (/[^A-Za-z0-9]/.test(p) || (/[a-z]/.test(p) && /[A-Z]/.test(p))) s++
  const score = Math.min(4, Math.max(1, s)) as 1 | 2 | 3 | 4
  return { score, label: ['', 'Weak', 'Fair', 'Good', 'Strong'][score] }
}

const BAR = ['', 'bg-danger', 'bg-amber', 'bg-blue', 'bg-accent']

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

  const checks = rules(next, confirm)
  const s = strength(next)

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
      if (forced) navigate('/', { replace: true })
      else setSaved(true)
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors)
        if (Object.keys(err.fieldErrors).length === 0) setError(err.message)
      } else {
        setError('Your password could not be changed. Try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={forced ? 'Set your own password' : 'Password'}
        description={forced ? 'You signed in with a temporary password. Choose a private one before you continue.' : 'Change the password you use to sign in. You stay signed in on this device.'}
      />

      {forced && <Banner tone="warning">The rest of the system opens once you have set your own password.</Banner>}
      {saved && <Banner tone="success">Password changed. Use the new one next time you sign in.</Banner>}

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <form onSubmit={onSubmit} noValidate className="rounded-2xl border border-line bg-surface shadow-card">
          <div className="flex items-center gap-4 border-b border-line px-5 py-5 sm:px-6">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-soft text-amber-ink">
              <KeyRound className="size-[22px]" strokeWidth={1.75} aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 className="text-md font-semibold text-ink">{forced ? 'Choose your password' : 'Change password'}</h2>
              <p className="text-sm text-ink-3">Only you should know it. The Accounts Office never asks for it.</p>
            </div>
          </div>

          <div className="flex flex-col gap-5 p-5 sm:p-6">
            {error && <Alert tone="danger">{error}</Alert>}
            <PasswordField
              label={forced ? 'Temporary password' : 'Current password'}
              autoComplete="current-password"
              required
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              error={errors.current_password}
            />

            <div className="grid gap-5 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <PasswordField label="New password" autoComplete="new-password" required value={next} onChange={(e) => setNext(e.target.value)} error={errors.new_password} />
                {/* Strength meter */}
                <div className="flex items-center gap-3" aria-live="polite">
                  <span className="grid flex-1 grid-cols-4 gap-1" aria-hidden>
                    {[1, 2, 3, 4].map((i) => (
                      <span key={i} className={cx('h-1.5 rounded-full transition-colors', i <= s.score ? BAR[s.score] : 'bg-surface-2')} />
                    ))}
                  </span>
                  <span className="w-14 text-right text-sm font-medium text-ink-2">{s.label && <span className="sr-only">Strength: </span>}{s.label}</span>
                </div>
              </div>
              <PasswordField label="Confirm new password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
            </div>

            {/* Live checklist */}
            <ul className="grid gap-2 rounded-xl bg-surface-2/70 p-4 sm:grid-cols-3" aria-label="Password requirements">
              {checks.map((c) => (
                <li key={c.label} className={cx('flex items-center gap-2 text-sm', c.ok ? 'text-ink' : 'text-ink-3')}>
                  <span className={cx('flex size-5 shrink-0 items-center justify-center rounded-full transition-colors', c.ok ? 'bg-accent text-white' : 'bg-surface text-ink-3 ring-1 ring-line-strong')}>
                    {c.ok ? <Check className="size-3" strokeWidth={3} aria-hidden /> : <X className="size-3" strokeWidth={2.5} aria-hidden />}
                  </span>
                  {c.label}
                  <span className="sr-only">{c.ok ? '(done)' : '(not yet)'}</span>
                </li>
              ))}
            </ul>
            <p className="-mt-2 text-sm text-ink-3">Common passwords and ones that contain your name or email address are refused.</p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 rounded-b-2xl border-t border-line bg-surface-2/40 px-5 py-3.5 sm:px-6">
            <Button type="submit" variant="primary" size="lg" loading={submitting}>
              {forced ? 'Set password and continue' : 'Change password'}
            </Button>
          </div>
        </form>

        <div className="flex flex-col gap-6">
          {user && (
            <Card title="Your account">
              <div className="flex items-center gap-3">
                <Avatar name={user.full_name} />
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{user.full_name}</p>
                  <p className="truncate text-sm text-ink-3">{user.email}</p>
                </div>
              </div>
              {user.last_login_at && (
                <p className="mt-4 border-t border-line pt-4 text-sm text-ink-2">
                  Last sign-in <span className="font-medium text-ink">{formatDateTime(user.last_login_at)}</span>
                </p>
              )}
            </Card>
          )}

          <Card title="Good habits">
            <ul className="flex flex-col gap-4 text-sm text-ink-2">
              <li className="flex gap-3">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.75} aria-hidden />
                <span>A short sentence is easier to remember and harder to guess than one word, e.g. “Ama pays fees 4 times”.</span>
              </li>
              <li className="flex gap-3">
                <MessageSquareWarning className="mt-0.5 size-4 shrink-0 text-orange-ink" strokeWidth={1.75} aria-hidden />
                <span>Never share it, even with colleagues. Each person’s actions are recorded in the audit trail under their own name.</span>
              </li>
              <li className="flex gap-3">
                <LogOut className="mt-0.5 size-4 shrink-0 text-blue-ink" strokeWidth={1.75} aria-hidden />
                <span>Sign out when you leave a shared computer.</span>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}
