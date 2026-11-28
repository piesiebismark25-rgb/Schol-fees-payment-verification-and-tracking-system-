import type { ReactNode } from 'react'

/** Page title with the signature double rule beneath it. */
export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="rule-double flex flex-col gap-4 pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-serif text-2xl font-medium tracking-[-0.02em] text-ink">{title}</h1>
        {description && <p className="mt-1.5 max-w-[65ch] text-base text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  )
}
