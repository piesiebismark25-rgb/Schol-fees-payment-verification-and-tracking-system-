import { useId } from 'react'
import { cx } from '../../lib/cx'

/** On/off setting in a bordered row: label and explanation on the left, switch on the right. */
export function Switch({ label, description, checked, onChange, disabled }: { label: string; description?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const id = useId()
  return (
    <label htmlFor={id} className={cx('flex items-center justify-between gap-4 rounded-xl border border-line p-4', disabled ? 'opacity-60' : 'cursor-pointer hover:border-line-strong')}>
      <span className="min-w-0">
        <span className="block font-medium text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-sm text-ink-3">{description}</span>}
      </span>
      <span className="relative inline-flex shrink-0">
        <input id={id} type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span
          aria-hidden
          className={cx(
            'h-6 w-11 rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent',
            checked ? 'bg-accent' : 'bg-line-strong',
          )}
        />
        <span aria-hidden className={cx('absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform', checked && 'translate-x-5')} />
      </span>
    </label>
  )
}
