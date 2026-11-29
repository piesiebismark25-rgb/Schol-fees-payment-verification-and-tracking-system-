import { Inbox, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** What belongs here, and the one action that fills it. */
export function EmptyState({ icon: Icon = Inbox, title, children, action }: { icon?: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[26rem] flex-col items-center px-4 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent">
        <Icon className="size-6" strokeWidth={1.75} aria-hidden />
      </span>
      <p className="mt-4 text-md font-semibold text-ink">{title}</p>
      {children && <p className="mt-1 text-base text-ink-2">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
