import type { ReactNode } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { Seal } from '../components/Seal'

/**
 * Split screen: deep green identity panel (crest, college name, motto) on the left,
 * a clean white form on the right. On phones the panel becomes a compact green band on top.
 */
export function AuthLayout({ title, intro, children, footer }: { title: string; intro?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const { institution } = useAuth()

  return (
    <div className="flex min-h-dvh flex-col bg-surface lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* Identity panel */}
      <aside className="relative overflow-hidden bg-accent-deep text-white">
        {/* Quiet framing line, like the rim of the crest's shield */}
        <div className="pointer-events-none absolute inset-4 hidden border border-white/10 lg:block lg:inset-8" aria-hidden />

        {/* Phones: compact band */}
        <div className="relative flex items-center gap-3 px-5 py-5 lg:hidden">
          <Seal size="md" />
          <div className="min-w-0">
            <p className="font-display text-sm leading-tight font-bold uppercase">{institution.name}</p>
            <p className="mt-0.5 text-sm text-brand-pale">Accounts Office · Fees Verification</p>
          </div>
        </div>

        {/* Desktop: full identity */}
        <div className="relative hidden h-full flex-col items-center justify-center px-12 py-16 text-center lg:flex">
          <Seal size="lg" />
          <p className="mt-8 max-w-[26rem] font-display text-2xl leading-tight font-bold uppercase xl:text-3xl">{institution.name}</p>
          <div className="mt-5 h-[3px] w-14 bg-brand-bright" aria-hidden />
          <p className="mt-5 font-display text-md font-semibold text-brand-pale">Accounts Office</p>
          <p className="mt-1 text-base text-white/75">School Fees Payment Verification and Tracking System</p>
          {institution.motto && (
            <p className="absolute right-0 bottom-14 left-0 text-sm tracking-[0.18em] text-brand-pale/80 uppercase">{institution.motto}</p>
          )}
        </div>
      </aside>

      {/* Form side */}
      <main className="flex flex-1 flex-col">
        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10 sm:py-14">
          <div className="w-full max-w-[25rem]">
            <h1 className="rule-brand pb-3 font-display text-2xl font-bold text-ink">{title}</h1>
            {intro && <div className="mt-4 text-base text-ink-2">{intro}</div>}
            <div className="mt-7">{children}</div>
            {footer && <div className="mt-8 border-t border-line pt-5 text-sm text-ink-2">{footer}</div>}
          </div>
        </div>
        <footer className="px-5 pb-6 text-center text-xs text-ink-3 sm:px-10 lg:text-left">
          © {new Date().getFullYear()} {institution.name}. Fee records and receipts are confidential; every access is logged.
        </footer>
      </main>
    </div>
  )
}
