import { LoaderCircle } from 'lucide-react'

export function FullPageStatus({ label }: { label: string }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper" role="status" aria-live="polite">
      <div className="flex items-center gap-2.5 text-base text-ink-2">
        <LoaderCircle className="size-4 animate-spin text-accent" strokeWidth={1.75} aria-hidden />
        {label}…
      </div>
    </div>
  )
}
