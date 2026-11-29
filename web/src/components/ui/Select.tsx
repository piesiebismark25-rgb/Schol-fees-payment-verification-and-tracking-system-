import { ChevronDown } from 'lucide-react'
import { useId, type SelectHTMLAttributes } from 'react'
import { cx } from '../../lib/cx'

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label?: string
  error?: string
  hint?: string
  options: Array<{ value: string; label: string }>
  placeholder?: string
  /** Compact height for filter bars. */
  compact?: boolean
}

export function Select({ label, error, hint, options, placeholder, compact, className, ...rest }: SelectProps) {
  const id = useId()
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={id}
          aria-invalid={!!error || undefined}
          className={cx(
            'w-full appearance-none rounded-md border bg-surface pr-9 pl-3 text-base text-ink',
            compact ? 'h-10 focus:border-accent focus:shadow-[0_0_0_3px_var(--color-accent-soft)] focus:outline-none' : 'h-10 focus:outline-2 focus:outline-offset-2 focus:outline-accent',
            error ? 'border-danger' : 'border-line-strong hover:border-ink-3',
          )}
          {...rest}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-3" strokeWidth={1.5} aria-hidden />
      </div>
      {error ? <p className="text-sm text-danger">{error}</p> : hint ? <p className="text-sm text-ink-3">{hint}</p> : null}
    </div>
  )
}
