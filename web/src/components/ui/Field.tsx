import { Eye, EyeOff } from 'lucide-react'
import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from '../../lib/cx'

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  hint?: ReactNode
  error?: string
  /** Shown right of the label, e.g. a "Forgot password?" link. */
  aside?: ReactNode
}

const inputClass = (invalid: boolean) =>
  cx(
    'h-10 w-full rounded-md border bg-surface px-3 text-base text-ink placeholder:text-ink-3',
    'transition-colors duration-150 ease-out',
    'focus:outline-2 focus:outline-offset-2 focus:outline-accent',
    'disabled:bg-surface-2 disabled:text-ink-3',
    invalid ? 'border-danger' : 'border-line-strong hover:border-ink-3',
  )

export function TextField({ label, hint, error, aside, className, ...input }: FieldProps) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} aside={aside} className={className}>
      <input
        id={id}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={inputClass(!!error)}
        {...input}
      />
    </FieldShell>
  )
}

export function PasswordField({ label, hint, error, aside, className, ...input }: FieldProps) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} aside={aside} className={className}>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={cx(inputClass(!!error), 'pr-10')}
          {...input}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-ink-3 hover:text-ink"
        >
          {visible ? <EyeOff className="size-4" strokeWidth={1.5} /> : <Eye className="size-4" strokeWidth={1.5} />}
        </button>
      </div>
    </FieldShell>
  )
}

function FieldShell({
  id,
  label,
  hint,
  error,
  aside,
  className,
  children,
}: {
  id: string
  label: string
  hint?: ReactNode
  error?: string
  aside?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-3">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
