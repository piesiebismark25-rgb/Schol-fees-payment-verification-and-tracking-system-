import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'

export interface Column<T> {
  key: string
  header: ReactNode
  cell: (row: T) => ReactNode
  align?: 'left' | 'right'
  /** Hide on narrow screens. */
  hideOnMobile?: boolean
  className?: string
}

export interface PageMeta {
  page: number
  per_page: number
  total: number
  pages: number
}

/**
 * Dense data table: left-aligned text, right-aligned numbers, sticky header,
 * empty and loading states inside the table frame.
 */
export function Table<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  empty,
  caption,
}: {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string | number
  loading?: boolean
  empty: ReactNode
  caption?: string
}) {
  return (
    // `relative` keeps visually-hidden (sr-only) labels inside the scroll area instead of widening the page.
    <div className="relative overflow-x-auto rounded-lg border border-line bg-surface">
      <table className="w-full border-collapse text-base">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-line bg-surface-2/60">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cx(
                  'sticky top-0 h-9 px-3 text-sm font-medium whitespace-nowrap text-ink-2',
                  c.align === 'right' ? 'text-right' : 'text-left',
                  c.hideOnMobile && 'hidden md:table-cell',
                )}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading && rows.length === 0
            ? Array.from({ length: 4 }, (_, i) => (
                <tr key={i} className="border-b border-line last:border-0">
                  {columns.map((c) => (
                    <td key={c.key} className={cx('h-11 px-3', c.hideOnMobile && 'hidden md:table-cell')}>
                      <span className="block h-3 w-3/4 animate-pulse rounded-sm bg-surface-2" />
                    </td>
                  ))}
                </tr>
              ))
            : rows.map((row) => (
                <tr key={rowKey(row)} className="border-b border-line transition-colors last:border-0 hover:bg-surface-2/60">
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={cx(
                        'h-11 px-3 align-middle',
                        c.align === 'right' ? 'text-right tabular' : 'text-left',
                        c.hideOnMobile && 'hidden md:table-cell',
                        c.className,
                      )}
                    >
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
          {!loading && rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-3 py-10">
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export function Pagination({ meta, onPage }: { meta: PageMeta; onPage: (page: number) => void }) {
  if (meta.total === 0) return null
  const from = (meta.page - 1) * meta.per_page + 1
  const to = Math.min(meta.total, meta.page * meta.per_page)
  return (
    <div className="mt-3 flex items-center justify-between gap-4 text-sm text-ink-2">
      <p className="tabular">
        {from}–{to} of {meta.total}
      </p>
      {meta.pages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPage(meta.page - 1)}
            disabled={meta.page <= 1}
            aria-label="Previous page"
            className="flex size-8 items-center justify-center rounded-md hover:bg-surface-2 disabled:opacity-40"
          >
            <ChevronLeft className="size-4" strokeWidth={1.5} />
          </button>
          <span className="tabular px-1">
            Page {meta.page} of {meta.pages}
          </span>
          <button
            type="button"
            onClick={() => onPage(meta.page + 1)}
            disabled={meta.page >= meta.pages}
            aria-label="Next page"
            className="flex size-8 items-center justify-center rounded-md hover:bg-surface-2 disabled:opacity-40"
          >
            <ChevronRight className="size-4" strokeWidth={1.5} />
          </button>
        </div>
      )}
    </div>
  )
}

/** What belongs here, and the one action that fills it. */
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mx-auto max-w-[28rem] text-center">
      <p className="font-medium text-ink">{title}</p>
      {children && <p className="mt-1 text-sm text-ink-2">{children}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}
