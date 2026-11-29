import { cx } from '../../lib/cx'

/** A pulsing placeholder block. Shape it like the content it stands in for. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cx('block animate-pulse rounded-md bg-surface-2', className)} />
}

/** Skeleton of a StatCard row. */
export function StatCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-[10px]" />
            <Skeleton className="h-3.5 w-28" />
          </div>
          <Skeleton className="mt-4 h-7 w-16" />
          <Skeleton className="mt-2.5 h-3 w-32" />
        </div>
      ))}
    </div>
  )
}

/** Skeleton of a card with a few lines of content. */
export function CardSkeleton({ lines = 4, className }: { lines?: number; className?: string }) {
  return (
    <div className={cx('rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6', className)} aria-hidden>
      <Skeleton className="h-4 w-40" />
      <div className="mt-6 space-y-4">
        {Array.from({ length: lines }, (_, i) => (
          <Skeleton key={i} className={cx('h-3.5', i % 3 === 2 ? 'w-1/2' : i % 2 ? 'w-3/4' : 'w-full')} />
        ))}
      </div>
    </div>
  )
}

/** Generic page skeleton used while a route's data first loads. */
export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-6" role="status" aria-label="Loading">
      <div>
        <Skeleton className="h-7 w-64" />
        <Skeleton className="mt-3 h-3.5 w-96 max-w-full" />
      </div>
      <CardSkeleton lines={6} />
    </div>
  )
}
