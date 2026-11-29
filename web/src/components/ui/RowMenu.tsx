import { Ellipsis, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cx } from '../../lib/cx'

export interface RowMenuItem {
  label: string
  icon: LucideIcon
  onSelect: () => void
  danger?: boolean
}

/**
 * "More actions" button for a table row. Opens a small menu; arrow keys move between items,
 * Escape or a click outside closes it and returns focus to the button.
 */
export function RowMenu({ label, items, triggerClassName }: { label: string; items: RowMenuItem[]; triggerClassName?: string }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ top: number; right: number; up: boolean }>({ top: 0, right: 0, up: false })
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    box.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus()
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  const move = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const all = Array.from(box.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? [])
    const i = all.indexOf(document.activeElement as HTMLElement)
    all[(i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus()
  }

  if (items.length === 0) return null

  return (
    <div ref={box} className="relative flex text-left">
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          // Fixed to the window so a scrolling table never clips the menu; opens upward near the bottom.
          const r = button.current!.getBoundingClientRect()
          const up = window.innerHeight - r.bottom < 56 * items.length + 24
          setPos({ top: up ? r.top - 4 : r.bottom + 4, right: window.innerWidth - r.right, up })
          setOpen(!open)
        }}
        className={cx(triggerClassName ?? 'flex size-9 items-center justify-center rounded-lg text-ink-2 hover:bg-surface-2 hover:text-ink', open && 'bg-surface-2 text-ink')}
      >
        <Ellipsis className="size-5" strokeWidth={1.75} />
      </button>
      {open && (
        <div
          role="menu"
          onKeyDown={move}
          style={{ top: pos.top, right: pos.right, transform: pos.up ? 'translateY(-100%)' : undefined }}
          className="animate-fade-in fixed z-40 w-56 rounded-xl border border-line bg-surface p-1.5 shadow-float"
        >
          {items.map((it) => (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                it.onSelect()
              }}
              className={cx(
                'flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-base outline-none',
                it.danger ? 'text-danger hover:bg-danger-soft focus:bg-danger-soft' : 'text-ink hover:bg-surface-2 focus:bg-surface-2',
              )}
            >
              <it.icon className={cx('size-[18px]', it.danger ? 'text-danger' : 'text-ink-3')} strokeWidth={1.75} aria-hidden />
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
