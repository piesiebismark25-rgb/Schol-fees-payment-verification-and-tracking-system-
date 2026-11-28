import type { ReactNode } from 'react'

/** Page title in bold green Montserrat over a hairline with the bright-green brand bar. */
export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="rule-brand flex flex-col gap-4 pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold text-accent">{title}</h1>
        {description && <p className="mt-1.5 max-w-[68ch] text-base text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  )
}
