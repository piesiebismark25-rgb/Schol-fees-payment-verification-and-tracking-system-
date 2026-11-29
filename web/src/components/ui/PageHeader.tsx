import type { ReactNode } from 'react'

/** Every page starts here: title (28 bold), one-line description, primary action on the right. */
export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-2xl leading-tight font-bold text-ink">{title}</h1>
        {description && <p className="mt-1.5 max-w-[70ch] text-base text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
