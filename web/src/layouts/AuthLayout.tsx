import type { ReactNode } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { Seal } from '../components/Seal'

/**
 * Split screen. Left: deep green identity panel (crest, college name, motto).
 * Right: pure white, the form sits directly on the page — big heading, one line of context,
 * filled fields — centred, with a plain copyright footer.
 */
export function AuthLayout({
  title,
  subtitle,
  intro,
  children,
  footer,
}: {
  title: string
  subtitle?: ReactNode
  /** Longer explanation (recovery and setup pages). */
  intro?: ReactNode
  children: ReactNode
  /** Secondary link or note under the form. */
  footer?: ReactNode
}) {
  const { institution } = useAuth()

  return (
    <div className="flex min-h-dvh flex-col bg-surface lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Identity panel */}
      <aside className="relative overflow-hidden bg-accent-deep text-white">
        <div className="pointer-events-none absolute inset-4 hidden rounded-xl border border-white/10 lg:block lg:inset-8" aria-hidden />

        <div className="relative flex items-center gap-3 px-5 py-5 lg:hidden">
          <Seal size="md" />
          <div className="min-w-0">
            <p className="font-display text-sm leading-tight font-bold uppercase">{institution.name}</p>
            <p className="mt-0.5 text-sm text-brand-pale">Accounts Office · Fees Verification</p>
          </div>
        </div>

        <div className="relative hidden h-full flex-col items-center justify-center px-12 py-16 text-center lg:flex">
          <Seal size="lg" />
          <p className="mt-8 max-w-[24rem] font-display text-2xl leading-tight font-bold uppercase xl:text-3xl">{institution.name}</p>
          <div className="mt-5 h-[3px] w-14 rounded-full bg-brand-bright" aria-hidden />
          <p className="mt-5 font-display text-md font-semibold text-brand-pale">Accounts Office</p>
          <p className="mt-1 max-w-[22rem] text-base text-white/75">School Fees Payment Verification and Tracking System</p>
          {institution.motto && (
            <p className="absolute right-0 bottom-14 left-0 text-sm tracking-[0.18em] text-brand-pale/80 uppercase">{institution.motto}</p>
          )}
        </div>
      </aside>

      {/* Form side */}
      <main className="flex flex-1 flex-col">
        <div className="flex flex-1 items-center justify-center px-6 py-12 sm:px-12">
          <div className="w-full max-w-[24rem]">
            <h1 className="text-center font-display text-3xl font-bold text-ink sm:text-[2.5rem] sm:leading-[1.1]">{title}</h1>
            {subtitle && <p className="mt-3 text-center text-md text-ink-2">{subtitle}</p>}
            {intro && <div className="mt-3 text-center text-base text-ink-2">{intro}</div>}
            <div className="mt-9">{children}</div>
            {footer && <div className="mt-8 text-center text-base text-ink-2">{footer}</div>}
          </div>
        </div>

        <footer className="px-6 py-5 text-center text-sm text-ink-3">
          © {new Date().getFullYear()} {institution.name}
        </footer>
      </main>
    </div>
  )
}
