import type { ReactNode } from 'react'
import { InstitutionMark } from '../components/InstitutionMark'

/** Sign-in, password recovery and setup: one column, left-aligned, no decoration. */
export function AuthLayout({ title, intro, children, footer }: { title: string; intro?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="mx-auto w-full max-w-5xl px-4 pt-6 sm:px-8 sm:pt-10">
        <InstitutionMark />
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 px-4 py-10 sm:px-8 sm:py-16 lg:py-20">
        <div className="w-full max-w-[25rem] lg:ml-[8.333%]">
          <h1 className="rule-double pb-4 font-serif text-2xl font-medium tracking-[-0.02em] sm:text-3xl sm:tracking-[-0.025em]">
            {title}
          </h1>
          {intro && <div className="mt-4 text-base text-ink-2">{intro}</div>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-8 text-sm text-ink-2">{footer}</div>}
        </div>
      </main>

      <footer className="mx-auto w-full max-w-5xl px-4 pb-6 text-xs text-ink-3 sm:px-8">
        Fee records and receipts are confidential. Access is logged.
      </footer>
    </div>
  )
}
