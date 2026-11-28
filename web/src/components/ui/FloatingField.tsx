import { Eye, EyeOff } from 'lucide-react'
import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from '../../lib/cx'

interface FloatingFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'placeholder'> {
  label: string
  error?: string
  /** Right-aligned link under the field (e.g. "Forgot password?"). */
  below?: ReactNode
  /** Adds a show/hide toggle and starts hidden. */
  password?: boolean
}

/**
 * Underline field with a floating label: the label sits in the field until it is focused or filled,
 * then rises above it; a green line draws across from the left on focus.
 */
export function FloatingField({ label, error, below, password = false, className, ...input }: FloatingFieldProps) {
  const id = useId()
  const [visible, setVisible] = useState(false)

  return (
    <div className={className}>
      <div className="relative pt-5">
        <input
          id={id}
          type={password ? (visible ? 'text' : 'password') : input.type}
          placeholder=" "
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cx(
            'peer block h-11 w-full border-0 border-b bg-transparent px-0 text-md text-ink outline-none',
            password && 'pr-10',
            error ? 'border-danger' : 'border-line-strong hover:border-ink-3',
          )}
          {...input}
        />
        <label
          htmlFor={id}
          className={cx(
            'pointer-events-none absolute left-0 origin-left transition-all duration-150 ease-out',
            // resting (empty, not focused): inside the field
            'top-[1.95rem] text-md text-ink-3',
            // raised: focused or filled
            'peer-focus:top-0 peer-focus:text-sm peer-focus:font-medium peer-focus:text-accent',
            'peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:text-sm peer-[:not(:placeholder-shown)]:font-medium',
            error ? 'peer-[:not(:placeholder-shown)]:text-danger' : 'peer-[:not(:placeholder-shown)]:text-ink-2',
          )}
        >
          {label}
        </label>
        {/* focus line */}
        <span
          aria-hidden
          className={cx(
            'pointer-events-none absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 transition-transform duration-200 ease-out peer-focus:scale-x-100',
            error ? 'bg-danger' : 'bg-accent',
          )}
        />
        {password && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            className="absolute right-0 bottom-0 flex h-11 w-10 items-center justify-center text-ink-3 hover:text-accent"
          >
            {visible ? <EyeOff className="size-[18px]" strokeWidth={1.75} /> : <Eye className="size-[18px]" strokeWidth={1.75} />}
          </button>
        )}
      </div>
      {(error || below) && (
        <div className="mt-2 flex items-start justify-between gap-4">
          {error ? (
            <p id={`${id}-error`} className="text-sm text-danger">
              {error}
            </p>
          ) : (
            <span />
          )}
          {below}
        </div>
      )}
    </div>
  )
}
