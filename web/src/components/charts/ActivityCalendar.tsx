import { useState } from 'react'
import type { ActivityDay } from './ActivityChart'

/**
 * Activity calendar: one square per day, weeks as columns (Mon–Sun rows), shaded on a single
 * green ramp from the crest (sequential: lighter = quieter). Hover for the day's breakdown;
 * a table carries the same numbers for screen readers.
 */
const LEVELS = [
  'var(--color-surface-2)',
  'color-mix(in oklab, var(--color-accent) 22%, white)',
  'color-mix(in oklab, var(--color-accent) 48%, white)',
  'var(--color-accent)',
  'var(--color-accent-deep)',
]
const WEEKDAYS = ['Mon', '', 'Wed', '', 'Fri', '', '']

const parse = (d: string) => new Date(d + 'T00:00:00Z')
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => parse(d).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o })

export function ActivityCalendar({ days }: { days: ActivityDay[] }) {
  const [hover, setHover] = useState<number | null>(null)
  if (days.length === 0) return null

  const totals = days.map((d) => d.sign_ins + d.changes)
  const max = Math.max(1, ...totals)
  const level = (v: number) => (v === 0 ? 0 : Math.min(4, Math.ceil((v / max) * 4)))

  // Pad the start so the first column begins on a Monday.
  const firstDow = (parse(days[0].date).getUTCDay() + 6) % 7 // Mon = 0
  const cells: Array<number | null> = [...Array(firstDow).fill(null), ...days.map((_, i) => i)]
  const weeks = Math.ceil(cells.length / 7)

  // Month label above the first column in which a new month starts.
  const monthLabels: Array<string | null> = Array.from({ length: weeks }, (_, w) => {
    const idx = cells.slice(w * 7, w * 7 + 7).find((c) => c !== null)
    if (idx === undefined || idx === null) return null
    const d = parse(days[idx].date)
    const prevIdx = w > 0 ? cells.slice((w - 1) * 7, w * 7).find((c) => c !== null) : null
    const prev = prevIdx !== null && prevIdx !== undefined ? parse(days[prevIdx].date) : null
    return !prev || prev.getUTCMonth() !== d.getUTCMonth() ? fmt(days[idx].date, { month: 'short' }) : null
  })

  const busiest = totals.indexOf(Math.max(...totals))
  const activeDays = totals.filter((t) => t > 0).length
  const sum = totals.reduce((a, b) => a + b, 0)

  return (
    <div>
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
      <div className="relative min-w-0 overflow-x-auto pb-1">
        <div className="inline-grid grid-cols-[auto_1fr] gap-x-2">
          <span />
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${weeks}, 1.375rem)` }}>
            {monthLabels.map((m, i) => (
              <span key={i} className="h-4 text-[11px] whitespace-nowrap text-ink-3">
                {m}
              </span>
            ))}
          </div>

          <div className="grid grid-rows-7 gap-1">
            {WEEKDAYS.map((w, i) => (
              <span key={i} className="flex h-[1.375rem] items-center text-[11px] text-ink-3">
                {w}
              </span>
            ))}
          </div>
          <div className="grid grid-flow-col grid-rows-7 gap-1" onMouseLeave={() => setHover(null)}>
            {cells.map((c, i) =>
              c === null ? (
                <span key={`pad-${i}`} className="size-[1.375rem]" />
              ) : (
                <span
                  key={days[c].date}
                  onMouseEnter={() => setHover(c)}
                  className={`size-[1.375rem] rounded-[4px] ${hover === c ? 'outline-2 outline-offset-1 outline-ink' : ''}`}
                  style={{ background: LEVELS[level(totals[c])] }}
                />
              ),
            )}
          </div>
        </div>
      </div>

        <dl className="grid shrink-0 grid-cols-3 gap-4 md:w-44 md:grid-cols-1 md:gap-5 md:border-l md:border-line md:pl-6">
          <div>
            <dt className="text-sm text-ink-3">Recorded actions</dt>
            <dd className="figure mt-0.5 text-2xl font-bold text-ink">{sum.toLocaleString()}</dd>
          </div>
          <div>
            <dt className="text-sm text-ink-3">Active days</dt>
            <dd className="figure mt-0.5 text-2xl font-bold text-ink">{activeDays}</dd>
          </div>
          <div>
            <dt className="text-sm text-ink-3">Busiest day</dt>
            <dd className="mt-1 text-base font-medium text-ink">{totals[busiest] > 0 ? fmt(days[busiest].date, { weekday: 'short', day: 'numeric', month: 'short' }) : '—'}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-3">
        <p aria-live="polite" className="min-h-4">
          {hover !== null ? (
            <>
              <span className="font-medium text-ink">{fmt(days[hover].date, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
              {' · '}
              {days[hover].sign_ins} sign-in{days[hover].sign_ins === 1 ? '' : 's'}, {days[hover].changes} change{days[hover].changes === 1 ? '' : 's'}
            </>
          ) : (
            'Point at a day for details'
          )}
        </p>
        <span className="flex items-center gap-1.5">
          Quiet
          {LEVELS.map((c, i) => (
            <span key={i} className="size-3 rounded-[3px]" style={{ background: c }} aria-hidden />
          ))}
          Busy
        </span>
      </div>

      <table className="sr-only">
        <caption>Recorded actions per day, last {days.length} days</caption>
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
    </div>
  )
}
