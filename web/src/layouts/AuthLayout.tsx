import { LifeBuoy, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { Seal } from '../components/Seal'

/**
 * Split screen: deep green identity panel (crest, college name, motto) on the left;
 * on the right, a soft green-tinted area with the form on a raised white card.
 * On phones the identity panel becomes a compact band on top.
 */
export function AuthLayout({
  title,
  eyebrow,
  intro,
  children,
  footer,
}: {
  title: string
  eyebrow?: string
  intro?: ReactNode
  children: ReactNode
  footer?: ReactNode
}) {
  const { institution } = useAuth()

  return (
    <div className="flex min-h-dvh flex-col bg-paper lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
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
        <div className="flex justify-end px-5 pt-5 sm:px-10 sm:pt-7">
          <a
            href={institution.email ? `mailto:${institution.email}` : '/forgot-password'}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm text-ink-2 shadow-card hover:border-accent hover:text-accent"
          >
            <LifeBuoy className="size-4" strokeWidth={1.75} aria-hidden />
            Need help signing in?
          </a>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-[27rem]">
            <div className="rounded-xl border border-line bg-surface px-6 py-8 shadow-card sm:px-9 sm:py-10">
              {eyebrow && <p className="text-sm font-semibold text-accent">{eyebrow}</p>}
              <h1 className="mt-1 font-display text-2xl font-bold text-ink">{title}</h1>
              {intro && <div className="mt-2 text-base text-ink-2">{intro}</div>}
              <div className="mt-7">{children}</div>
              <p className="mt-7 flex items-center justify-center gap-1.5 border-t border-line pt-5 text-xs text-ink-3">
                <ShieldCheck className="size-3.5 text-accent" strokeWidth={1.75} aria-hidden />
                Secure connection · every sign-in is recorded
              </p>
            </div>
            {footer && <div className="mt-5 px-2 text-center text-sm text-ink-2">{footer}</div>}
          </div>
        </div>

        <footer className="px-5 pb-6 text-center text-xs text-ink-3 sm:px-10">
          © {new Date().getFullYear()} {institution.name}. Fee records and receipts are confidential.
        </footer>
      </main>
    </div>
  )
}
