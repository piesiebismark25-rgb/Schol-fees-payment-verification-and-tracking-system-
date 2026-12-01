import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'

/** "Back to …" link styled as a small rounded button: arrow in a circle, then where it goes. */
export function BackButton({ to, children }: { to: string; children: string }) {
  return (
    <Link
      to={to}
      className="group inline-flex h-10 w-fit items-center gap-2.5 rounded-full border border-line-strong bg-surface py-1 pr-4 pl-1 text-sm font-semibold text-ink-2 shadow-[0_1px_2px_rgb(16_24_40/0.05)] transition-colors hover:border-accent/40 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <span className="flex size-8 items-center justify-center rounded-full bg-surface-2 text-ink-2 transition-[background-color,color,transform] group-hover:-translate-x-0.5 group-hover:bg-accent-soft group-hover:text-accent">
        <ArrowLeft className="size-4" strokeWidth={2} aria-hidden />
      </span>
      {children}
    </Link>
  )
}
