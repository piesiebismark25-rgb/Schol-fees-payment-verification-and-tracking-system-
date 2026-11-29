import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { cx } from '../../lib/cx'

type Tone = 'brand' | 'blue' | 'orange' | 'amber' | 'warning' | 'danger' | 'neutral'

const chips: Record<Tone, string> = {
  brand: 'bg-accent-soft text-accent',
  blue: 'bg-blue-soft text-blue-ink',
  orange: 'bg-orange-soft text-orange-ink',
  amber: 'bg-amber-soft text-amber-ink',
  warning: 'bg-warn-soft text-warn',
  danger: 'bg-danger-soft text-danger',
  neutral: 'bg-surface-2 text-ink-2',
}

/** KPI card: icon chip + label, big tabular figure, short sub-text. The whole card links to the detail. */
export function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  to,
  tone = 'brand',
}: {
  icon: LucideIcon
  label: string
  value: string | number
  sub: string
  to?: string
  tone?: Tone
}) {
  const body = (
    <>
      <div className="flex items-center gap-3">
        <span className={cx('flex size-10 shrink-0 items-center justify-center rounded-[10px]', chips[tone])}>
          <Icon className="size-5" strokeWidth={1.75} aria-hidden />
        </span>
        <span className="truncate text-base font-medium text-ink-2">{label}</span>
      </div>
      <p className={cx('figure mt-4 text-2xl leading-none font-semibold', tone === 'warning' ? 'text-warn' : tone === 'danger' ? 'text-danger' : 'text-ink')}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </p>
      <p className="mt-2 truncate text-sm text-ink-3">{sub}</p>
    </>
  )
  const box = 'block rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6'
  return to ? (
    <Link to={to} className={cx(box, 'transition-[border-color,box-shadow] hover:border-accent/30 hover:shadow-float')}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  )
}
