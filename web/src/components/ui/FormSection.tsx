import type { LucideIcon } from 'lucide-react'
import type { FormEvent, ReactNode } from 'react'

/**
 * Settings-style form section: title + one-line explanation on the left, the fields in a card on
 * the right, and the save action in the card footer. Stacks on narrow screens.
 */
export function FormSection({
  icon: Icon,
  title,
  description,
  children,
  footer,
  onSubmit,
}: {
  icon?: LucideIcon
  title: string
  description: ReactNode
  children: ReactNode
  /** Usually the save button (and a status note on its left). */
  footer?: ReactNode
  onSubmit?: (e: FormEvent) => void
}) {
  const body = (
    <>
      <div className="flex flex-col gap-5 p-5 sm:p-6">{children}</div>
      {footer && <div className="flex flex-wrap items-center justify-end gap-3 rounded-b-2xl border-t border-line bg-surface-2/40 px-5 py-3.5 sm:px-6">{footer}</div>}
    </>
  )
  return (
    <section className="grid gap-4 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-8">
      <div className="lg:pt-5">
        {Icon && (
          <span className="mb-3 flex size-10 items-center justify-center rounded-[10px] bg-accent-soft text-accent">
            <Icon className="size-5" strokeWidth={1.75} aria-hidden />
          </span>
        )}
        <h2 className="text-md font-semibold text-ink">{title}</h2>
        <p className="mt-1 text-base text-ink-2">{description}</p>
      </div>
      {onSubmit ? (
        <form onSubmit={onSubmit} noValidate className="rounded-2xl border border-line bg-surface shadow-card">
          {body}
        </form>
      ) : (
        <div className="rounded-2xl border border-line bg-surface shadow-card">{body}</div>
      )}
    </section>
  )
}
