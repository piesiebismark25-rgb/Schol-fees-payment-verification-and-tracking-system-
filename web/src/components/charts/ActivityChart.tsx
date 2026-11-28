import { useId, useState } from 'react'

export interface ActivityDay {
  date: string // YYYY-MM-DD
  sign_ins: number
  changes: number
}

const W = 640
const H = 300
const PAD = { top: 12, right: 8, bottom: 28, left: 32 }

const dayLabel = (d: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', ...opts })

/**
 * One series: recorded actions per day. Thin bars with a 2px gap and rounded data-ends on the
 * baseline, recessive grid, hover tooltip with the breakdown, and a table for screen readers.
 */
export function ActivityChart({ days }: { days: ActivityDay[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const titleId = useId()
  const totals = days.map((d) => d.sign_ins + d.changes)
  const max = Math.max(4, ...totals)
  const step = Math.max(1, Math.ceil(max / 4))
  const top = step * 4
  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const col = plotW / days.length
  const barW = Math.max(6, Math.min(28, col - 2 * 2 - 8))
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH

  const peak = totals.indexOf(Math.max(...totals))

  return (
    <figure className="relative" aria-labelledby={titleId}>
      <figcaption id={titleId} className="sr-only">
        Recorded actions per day, last {days.length} days
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-hidden onMouseLeave={() => setHover(null)}>
        {/* Gridlines + y labels */}
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(i * step)} y2={y(i * step)} stroke="var(--color-line)" strokeWidth={i === 0 ? 1 : 1} strokeDasharray={i === 0 ? undefined : '3 4'} />
            <text x={PAD.left - 8} y={y(i * step) + 4} textAnchor="end" className="fill-ink-3 text-[11px] tabular">
              {i * step}
            </text>
          </g>
        ))}

        {days.map((d, i) => {
          const total = totals[i]
          const cx = PAD.left + col * i + col / 2
          const h = total === 0 ? 0 : Math.max(3, y(0) - y(total))
          const r = Math.min(4, barW / 2, h)
          const x0 = cx - barW / 2
          const yTop = y(0) - h
          const active = hover === i
          return (
            <g key={d.date}>
              {/* hit target: the whole column */}
              <rect x={PAD.left + col * i} y={PAD.top} width={col} height={plotH} fill="transparent" onMouseEnter={() => setHover(i)} />
              {active && <rect x={PAD.left + col * i + 1} y={PAD.top} width={col - 2} height={plotH} rx={6} fill="var(--color-accent-soft)" pointerEvents="none" />}
              {h > 0 && (
                <path
                  d={`M${x0},${y(0)} V${yTop + r} Q${x0},${yTop} ${x0 + r},${yTop} H${x0 + barW - r} Q${x0 + barW},${yTop} ${x0 + barW},${yTop + r} V${y(0)} Z`}
                  fill={active || hover === null ? 'var(--color-accent)' : 'color-mix(in oklab, var(--color-accent) 55%, white)'}
                  pointerEvents="none"
                />
              )}
              {i === peak && total > 0 && hover === null && (
                <text x={cx} y={yTop - 6} textAnchor="middle" className="fill-ink-2 text-[11px] font-medium tabular">
                  {total}
                </text>
              )}
              {(i % 2 === (days.length - 1) % 2) && (
                <text x={cx} y={H - 8} textAnchor="middle" className="fill-ink-3 text-[11px]">
                  {dayLabel(d.date, { day: 'numeric', month: 'short' })}
                </text>
              )}
            </g>
          )
        })}
      </svg>

      {hover !== null && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-44 -translate-x-1/2 rounded-md border border-line bg-surface px-3 py-2 text-sm shadow-float"
          style={{ left: `${((PAD.left + col * hover + col / 2) / W) * 100}%` }}
          role="status"
        >
          <p className="font-medium text-ink">{dayLabel(days[hover].date, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
          <dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-3 text-ink-2">
            <dt>Sign-ins</dt>
            <dd className="text-right tabular">{days[hover].sign_ins}</dd>
            <dt>Changes</dt>
            <dd className="text-right tabular">{days[hover].changes}</dd>
            <dt className="font-medium text-ink">Total</dt>
            <dd className="text-right font-medium text-ink tabular">{totals[hover]}</dd>
          </dl>
        </div>
      )}

      <table className="sr-only">
        <caption>Recorded actions per day</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Sign-ins</th>
            <th scope="col">Changes</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <th scope="row">{d.date}</th>
              <td>{d.sign_ins}</td>
              <td>{d.changes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
