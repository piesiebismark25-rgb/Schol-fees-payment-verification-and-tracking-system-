import { ChevronLeft, ChevronRight, CircleAlert } from 'lucide-react'
import { Fragment, useState, type ReactNode } from 'react'
import { cx } from '../../lib/cx'
import { Button } from './Button'
import { Skeleton } from './Skeleton'

export interface Column<T> {
  key: string
  header: ReactNode
  cell: (row: T) => ReactNode
  /** Numbers and actions go right. */
  align?: 'left' | 'right'
  /** Hide on narrow screens. */
  hideBelow?: 'md' | 'lg'
  className?: string
}

export interface PageMeta {
  page: number
  per_page: number
  total: number
  pages: number
}

const hide = { md: 'hidden md:table-cell', lg: 'hidden lg:table-cell' }

/**
 * Data table in a card: optional toolbar (search + filters) above, sticky header (stays under the
 * 64px top bar), 56px rows with hover, right-aligned numbers, pagination below.
 * Handles loading (skeleton rows), empty and error states itself.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  caption,
  toolbar,
  loading = false,
  error = null,
  onRetry,
  empty,
  meta,
  onPage,
  expand,
  onRowClick,
}: {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string | number
  caption: string
  toolbar?: ReactNode
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  empty: ReactNode
  meta?: PageMeta
  onPage?: (page: number) => void
  /** Content shown under a row when it is expanded; return null for rows without details. */
  expand?: (row: T) => ReactNode | null
  /** Clicking anywhere on the row (except its own buttons and links) opens it. Keep a real link in the row for keyboard users. */
  onRowClick?: (row: T) => void
}) {
  const [open, setOpen] = useState<string | number | null>(null)
  const cols = columns.length + (expand ? 1 : 0)
  const showSkeleton = loading && rows.length === 0

  return (
    <div className="rounded-2xl border border-line bg-surface shadow-card">
      {toolbar && <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:px-5">{toolbar}</div>}

      <div className="relative overflow-x-auto lg:overflow-visible">
        <table className="w-full border-collapse text-base">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {expand && <th scope="col" className="z-[1] w-12 lg:sticky lg:top-16 border-b border-line bg-surface-2 first:rounded-tl-2xl" aria-label="Details" />}
              {columns.map((c, i) => (
                <th
                  key={c.key}
                  scope="col"
                  className={cx(
                    'z-[1] lg:sticky lg:top-16 h-11 border-b border-line bg-surface-2 px-4 text-xs font-semibold tracking-wide whitespace-nowrap text-ink-2 uppercase first:pl-5 last:pr-5',
                    !toolbar && i === 0 && !expand && 'rounded-tl-2xl',
                    !toolbar && i === columns.length - 1 && 'rounded-tr-2xl',
                    c.align === 'right' ? 'text-right' : 'text-left',
                    c.hideBelow && hide[c.hideBelow],
                  )}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {showSkeleton &&
              Array.from({ length: 6 }, (_, i) => (
                <tr key={i} className="border-b border-line last:border-0">
                  {expand && <td className="h-14 pl-5" />}
                  {columns.map((c) => (
                    <td key={c.key} className={cx('h-14 px-4 first:pl-5 last:pr-5', c.hideBelow && hide[c.hideBelow])}>
                      <Skeleton className={cx('h-3.5', c.align === 'right' ? 'ml-auto w-16' : 'w-3/4')} />
                    </td>
                  ))}
                </tr>
              ))}

            {!showSkeleton && error && (
              <tr>
                <td colSpan={cols} className="px-5 py-10">
                  <div className="flex flex-col items-center gap-3 text-center">
                    <CircleAlert className="size-6 text-danger" strokeWidth={1.75} aria-hidden />
                    <p className="text-base text-ink">{error}</p>
                    {onRetry && (
                      <Button size="sm" onClick={onRetry}>
                        Try again
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            )}

            {!showSkeleton && !error && rows.length === 0 && (
              <tr>
                <td colSpan={cols}>{empty}</td>
              </tr>
            )}

            {!showSkeleton &&
              !error &&
              rows.map((row) => {
                const key = rowKey(row)
                const details = expand ? expand(row) : null
                const isOpen = open === key
                return (
                  <Fragment key={key}>
                    <tr
                      onClick={
                        onRowClick &&
                        ((ev) => {
                          if ((ev.target as HTMLElement).closest('a, button, input, select, label, [role=menu]')) return
                          if (window.getSelection()?.toString()) return
                          onRowClick(row)
                        })
                      }
                      className={cx('border-b border-line transition-colors last:border-0', isOpen ? 'bg-surface-2/50' : 'hover:bg-surface-2/50', onRowClick && 'cursor-pointer', loading && 'opacity-60')}
                    >
                      {expand && (
                        <td className="h-14 pl-5 align-middle">
                          {details && (
                            <button
                              type="button"
                              onClick={() => setOpen(isOpen ? null : key)}
                              aria-expanded={isOpen}
                              aria-label={isOpen ? 'Hide details' : 'Show details'}
                              className="flex size-7 items-center justify-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink"
                            >
                              <ChevronRight className={cx('size-4 transition-transform', isOpen && 'rotate-90')} strokeWidth={1.75} />
                            </button>
                          )}
                        </td>
                      )}
                      {columns.map((c) => (
                        <td
                          key={c.key}
                          className={cx(
                            'h-14 px-4 align-middle first:pl-5 last:pr-5',
                            c.align === 'right' ? 'text-right tabular' : 'text-left',
                            c.hideBelow && hide[c.hideBelow],
                            c.className,
                          )}
                        >
                          {c.cell(row)}
                        </td>
                      ))}
                    </tr>
                    {isOpen && details && (
                      <tr className="border-b border-line bg-surface-2/50 last:border-0">
                        <td />
                        <td colSpan={columns.length} className="px-4 pb-4">
                          {details}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
          </tbody>
        </table>
      </div>

      {meta && meta.total > 0 && onPage && <Pager meta={meta} onPage={onPage} />}
    </div>
  )
}

/** Page numbers to show: always first and last, the current page with one each side, gaps as null. */
function pageList(page: number, pages: number): Array<number | null> {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1)
  const out: Array<number | null> = [1]
  const from = Math.max(2, Math.min(page - 1, pages - 4))
  const to = Math.min(pages - 1, Math.max(page + 1, 5))
  if (from > 2) out.push(null)
  for (let i = from; i <= to; i++) out.push(i)
  if (to < pages - 1) out.push(null)
  out.push(pages)
  return out
}

const pagerBtn =
  'flex size-9 items-center justify-center rounded-[10px] text-sm font-medium tabular transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

function Pager({ meta, onPage }: { meta: PageMeta; onPage: (p: number) => void }) {
  const from = (meta.page - 1) * meta.per_page + 1
  const to = Math.min(meta.total, meta.page * meta.per_page)
  const pages = Math.max(1, meta.pages)
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3">
      <p className="text-sm text-ink-2 tabular">
        Showing <span className="font-semibold text-ink">{from}–{to}</span> of <span className="font-semibold text-ink">{meta.total.toLocaleString()}</span>
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPage(meta.page - 1)}
          disabled={meta.page <= 1}
          aria-label="Previous page"
          className={cx(pagerBtn, 'border border-line-strong bg-surface text-ink-2 hover:bg-surface-2 hover:text-ink disabled:border-line disabled:bg-surface disabled:text-ink-3/50')}
        >
          <ChevronLeft className="size-4" strokeWidth={1.75} />
        </button>
        {pageList(meta.page, pages).map((p, i) =>
          p === null ? (
            <span key={`gap${i}`} className="w-6 text-center text-sm text-ink-3" aria-hidden>
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => p !== meta.page && onPage(p)}
              aria-label={`Page ${p}`}
              aria-current={p === meta.page ? 'page' : undefined}
              className={cx(pagerBtn, p === meta.page ? 'bg-accent text-white' : 'text-ink-2 hover:bg-surface-2 hover:text-ink')}
            >
              {p}
            </button>
          ),
        )}
        <button
          type="button"
          onClick={() => onPage(meta.page + 1)}
          disabled={meta.page >= pages}
          aria-label="Next page"
          className={cx(pagerBtn, 'border border-line-strong bg-surface text-ink-2 hover:bg-surface-2 hover:text-ink disabled:border-line disabled:bg-surface disabled:text-ink-3/50')}
        >
          <ChevronRight className="size-4" strokeWidth={1.75} />
        </button>
      </div>
    </nav>
  )
}

/** Search box for a table toolbar. */
export function TableSearch({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) {
  return (
    <label className="relative block flex-1">
      <span className="sr-only">{label}</span>
      <svg className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-[10px] border border-line-strong bg-surface pr-3 pl-9 text-base placeholder:text-ink-3 hover:border-ink-3 focus:border-accent focus:shadow-[0_0_0_3px_var(--color-accent-soft)] focus:outline-none"
      />
    </label>
  )
}
