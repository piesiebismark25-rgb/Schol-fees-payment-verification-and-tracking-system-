import { cx } from '../../lib/cx'

/** Small set of mutually exclusive filters (e.g. All / Active / Deactivated). */
export function Segmented<V extends string>({ label, value, options, onChange }: { label: string; value: V; options: Array<{ value: V; label: string }>; onChange: (v: V) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex h-10 shrink-0 items-center gap-1 rounded-[10px] bg-surface-2 p-1">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cx(
              'h-8 rounded-lg px-3.5 text-sm font-medium whitespace-nowrap transition-colors',
              on ? 'bg-surface text-ink shadow-[0_1px_2px_rgb(16_24_40/0.08),0_0_0_1px_var(--color-line)]' : 'text-ink-2 hover:text-ink',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
