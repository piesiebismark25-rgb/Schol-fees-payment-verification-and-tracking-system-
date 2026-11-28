import { Eye, EyeOff, type LucideIcon } from 'lucide-react'
import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from '../../lib/cx'

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'size'> {
  label: string
  hint?: ReactNode
  error?: string
  /** Shown right of the label, e.g. a "Forgot password?" link. */
  aside?: ReactNode
  /** Leading icon inside the input. */
  icon?: LucideIcon
  /** 'lg' = 52px filled field for sign-in style forms; 'md' = 40px outlined field for app forms. */
  size?: 'md' | 'lg'
}

const inputClass = (invalid: boolean, size: 'md' | 'lg', hasIcon: boolean) =>
  cx(
    'w-full border text-ink placeholder:text-ink-3',
    'transition-[border-color,box-shadow,background-color] duration-150 ease-out',
    'focus:border-accent focus:shadow-[0_0_0_4px_var(--color-accent-soft)] focus:outline-none',
    'disabled:bg-surface-2 disabled:text-ink-3',
    size === 'lg'
      ? cx('h-[3.25rem] rounded-lg bg-surface-2 text-md focus:bg-surface', invalid ? 'border-danger' : 'border-transparent hover:border-line-strong')
      : cx('h-10 rounded-md bg-surface text-base', invalid ? 'border-danger' : 'border-line-strong hover:border-ink-3'),
    hasIcon ? (size === 'lg' ? 'pl-11' : 'pl-10') : size === 'lg' ? 'pl-4' : 'pl-3',
  )

function LeadingIcon({ icon: Icon }: { icon?: LucideIcon }) {
  if (!Icon) return null
  return <Icon className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-ink-3" strokeWidth={1.75} aria-hidden />
}

export function TextField({ label, hint, error, aside, className, icon, size = 'md', ...input }: FieldProps) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} aside={aside} className={className}>
      <div className="relative">
        <LeadingIcon icon={icon} />
        <input
          id={id}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={cx(inputClass(!!error, size, !!icon), 'pr-3')}
          {...input}
        />
      </div>
    </FieldShell>
  )
}

export function PasswordField({ label, hint, error, aside, className, icon, size = 'md', ...input }: FieldProps) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} aside={aside} className={className}>
      <div className="relative">
        <LeadingIcon icon={icon} />
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={cx(inputClass(!!error, size, !!icon), 'pr-11')}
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
