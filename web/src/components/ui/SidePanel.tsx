import { X, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { cx } from '../../lib/cx'

type Tone = 'brand' | 'blue' | 'orange' | 'amber' | 'success' | 'danger'

const chips: Record<Tone, string> = {
  brand: 'bg-accent-soft text-accent',
  blue: 'bg-blue-soft text-blue-ink',
  orange: 'bg-orange-soft text-orange-ink',
  amber: 'bg-amber-soft text-amber-ink',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
}

/**
 * Right-hand panel for create/edit forms: the list stays visible behind it.
 * Floats with a small inset on larger screens; header with an icon chip, scrolling body,
 * footer pinned to the bottom. Escape or the backdrop closes it; focus moves in and back.
 */
export function SidePanel({
  open,
  title,
  description,
  icon: Icon,
  tone = 'brand',
  onClose,
  children,
  footer,
}: {
  open: boolean
  title: string
  description?: ReactNode
  icon?: LucideIcon
  tone?: Tone
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const first = panelRef.current?.querySelector<HTMLElement>('input:not([type=radio]), input:checked, select, textarea, button:not([data-close])')
    first?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus()
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="side-panel-title">
      <button type="button" aria-label="Close" className="animate-fade-in absolute inset-0 bg-ink/30" onClick={onClose} tabIndex={-1} />
      <div
        ref={panelRef}
        className="animate-panel-in absolute inset-y-0 right-0 flex w-full max-w-[32rem] flex-col overflow-hidden bg-surface shadow-float sm:inset-y-3 sm:right-3 sm:rounded-2xl"
      >
        <div className="flex items-start gap-4 border-b border-line px-6 py-4">
          {Icon && (
            <span className={cx('flex size-11 shrink-0 items-center justify-center rounded-xl', chips[tone])}>
              <Icon className="size-[22px]" strokeWidth={1.75} aria-hidden />
            </span>
          )}
          <div className="min-w-0 flex-1 pt-0.5">
            <h2 id="side-panel-title" className="text-xl leading-tight font-semibold text-ink">
              {title}
            </h2>
            {description && <p className="mt-1 text-base text-ink-2">{description}</p>}
          </div>
          <button
            type="button"
            data-close
            onClick={onClose}
            aria-label="Close panel"
            className="-mt-1 -mr-2 flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-3 hover:bg-surface-2 hover:text-ink"
          >
            <X className="size-5" strokeWidth={1.75} />
          </button>
        </div>
        <div className="flex-1 [scrollbar-width:none] overflow-y-auto px-6 py-5 [&::-webkit-scrollbar]:hidden">{children}</div>
        {footer && <div className="flex items-center justify-end gap-3 border-t border-line bg-surface-2/60 px-6 py-3.5">{footer}</div>}
      </div>
    </div>
  )
}

/** A titled group of fields inside a side panel. */
export function PanelSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3.5 border-t border-line pt-5 first:border-0 first:pt-0">
      <div>
        <h3 className="text-md font-semibold text-ink">{title}</h3>
        {description && <p className="mt-0.5 text-sm text-ink-3 [@media(max-height:760px)]:hidden">{description}</p>}
      </div>
      {children}
    </section>
  )
}
