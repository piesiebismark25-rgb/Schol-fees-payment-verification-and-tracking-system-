import type { LucideIcon } from 'lucide-react'
import { useRef, type KeyboardEvent } from 'react'
import { cx } from '../../lib/cx'

export interface TabItem<K extends string> {
  key: K
  label: string
  /** Shorter label for phones. */
  short?: string
  icon?: LucideIcon
}

/**
 * Page-level tabs in a rounded tray: the chosen tab is a white raised pill with a coloured icon.
 * Arrow keys move between tabs (roving focus), as screen-reader users expect.
 */
export function Tabs<K extends string>({ label, items, value, onChange, idPrefix }: { label: string; items: TabItem<K>[]; value: K; onChange: (k: K) => void; idPrefix: string }) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const onKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const n = (i + d + items.length) % items.length
    onChange(items[n].key)
    refs.current[n]?.focus()
  }
  return (
    <div role="tablist" aria-label={label} className="flex w-full gap-1 rounded-xl border border-line bg-surface-2 p-1 sm:w-fit">
      {items.map((t, i) => {
        const on = t.key === value
        return (
          <button
            key={t.key}
            ref={(el) => {
              refs.current[i] = el
            }}
            id={`${idPrefix}-tab-${t.key}`}
            role="tab"
            type="button"
            aria-selected={on}
            aria-controls={`${idPrefix}-panel`}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(t.key)}
            onKeyDown={(e) => onKey(e, i)}
            className={cx(
              'flex h-10 flex-1 items-center justify-center gap-2 rounded-lg px-3 sm:flex-none sm:px-4 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent',
              on ? 'bg-surface text-ink shadow-[0_1px_2px_rgb(16_24_40/0.08),0_0_0_1px_var(--color-line)]' : 'text-ink-2 hover:text-ink',
            )}
          >
            {t.icon && <t.icon className={cx('size-[18px]', on ? 'text-accent' : 'text-ink-3')} strokeWidth={1.75} aria-hidden />}
            {t.short ? (
              <>
                <span className="sm:hidden">{t.short}</span>
                <span className="hidden sm:inline">{t.label}</span>
              </>
            ) : (
              t.label
            )}
          </button>
        )
      })}
    </div>
  )
}
