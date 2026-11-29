import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'

/**
 * The one card: radius 16, 1px border, soft shadow, 24px padding (20 on small screens).
 * Header = title (16 semibold) left, optional action right. One job per card.
 * `flush` removes body padding (tables run edge to edge); the header keeps its padding.
 */
export function Card({
  title,
  description,
  action,
  children,
  footer,
  flush = false,
  className,
}: {
  title?: ReactNode
  description?: ReactNode
  action?: ReactNode
  children: ReactNode
  footer?: ReactNode
  flush?: boolean
  className?: string
}) {
  const hasHeader = title !== undefined || action !== undefined
  return (
    <section className={cx('flex flex-col rounded-2xl border border-line bg-surface shadow-card', className)}>
      {hasHeader && (
        <header className={cx('flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-5 pt-5 sm:px-6 sm:pt-6', flush ? 'pb-4' : 'pb-0')}>
          <div className="min-w-0">
            {title !== undefined && <h2 className="text-md font-semibold text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-ink-3">{description}</p>}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </header>
      )}
      <div className={cx('min-w-0 flex-1', !flush && (hasHeader ? 'px-5 pt-4 pb-5 sm:px-6 sm:pb-6' : 'p-5 sm:p-6'))}>{children}</div>
      {footer && <footer className="border-t border-line px-5 py-3.5 sm:px-6">{footer}</footer>}
    </section>
  )
}
