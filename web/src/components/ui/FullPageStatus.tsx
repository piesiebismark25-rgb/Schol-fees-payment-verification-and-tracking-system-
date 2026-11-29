import { useAuth } from '../../auth/AuthProvider'

/**
 * Branded full-page loading screen (app start, session check): the crest on a white seal with a
 * thin green ring turning around it, the college name and a slim indeterminate progress line.
 */
export function FullPageStatus({ label }: { label: string }) {
  const { institution } = useAuth()
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-surface px-6" role="status" aria-live="polite">
      <div className="relative size-28">
        <svg viewBox="0 0 112 112" className="animate-loading-ring absolute inset-0 size-full" aria-hidden>
          <circle cx="56" cy="56" r="53" fill="none" stroke="var(--color-accent-soft)" strokeWidth="3" />
          <circle cx="56" cy="56" r="53" fill="none" stroke="var(--color-accent)" strokeWidth="3" strokeLinecap="round" strokeDasharray="70 263" />
        </svg>
        <div className="absolute inset-2.5 flex items-center justify-center rounded-full bg-surface shadow-card">
          <img src={institution.logo_path || '/crest.png'} alt="" className="size-[4.5rem] object-contain" />
        </div>
      </div>

      <p className="mt-7 max-w-[22rem] text-center font-display text-md font-bold tracking-wide text-ink uppercase">{institution.name}</p>
      <p className="mt-1 text-base text-ink-3">Accounts Office</p>

      <div className="mt-6 h-1 w-48 overflow-hidden rounded-full bg-accent-soft" aria-hidden>
        <div className="animate-loading-line h-full w-2/5 rounded-full bg-accent" />
      </div>
      <p className="mt-3 text-sm text-ink-3">{label}…</p>
    </div>
  )
}
