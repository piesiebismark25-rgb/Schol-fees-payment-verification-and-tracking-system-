import { useEffect, useId, useRef, useState } from 'react'

export interface ActivityDay {
  date: string // YYYY-MM-DD
  sign_ins: number
  changes: number
}

const H = 260 // fixed drawing height: text stays 12px at every screen width
const PAD = { top: 16, right: 8, bottom: 28, left: 36 }
const GAP = 2 // surface gap between stacked segments

/*
 * Two series (validated pair, dataviz checker): sign-ins = crest green, changes = orange.
 * Orange is < 3:1 on white, so values are always available as text (legend + tooltip + table).
 */
const SERIES = [
  { key: 'sign_ins' as const, label: 'Sign-ins', color: 'var(--color-accent)' },
  { key: 'changes' as const, label: 'Changes', color: 'var(--color-orange)' },
]

const dayLabel = (d: string, opts: Intl.DateTimeFormatOptions) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', ...opts })

/**
 * Stacked bars per day (sign-ins below, changes on top), rounded data-end on the top segment,
 * recessive dashed grid, hover tooltip with the breakdown, legend, and a table for screen readers.
 */
export function ActivityChart({ days }: { days: ActivityDay[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const titleId = useId()
  const box = useRef<HTMLElement>(null)
  const [W, setW] = useState(640)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const totals = days.map((d) => d.sign_ins + d.changes)
  const max = Math.max(4, ...totals)
  const step = Math.max(1, Math.ceil(max / 4))
  const top = step * 4
  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const col = plotW / days.length
  const barW = Math.max(6, Math.min(32, col * 0.55))
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH
  const sums = SERIES.map((s) => days.reduce((a, d) => a + d[s.key], 0))

  return (
    <figure ref={box} className="relative" aria-labelledby={titleId}>
      <figcaption id={titleId} className="sr-only">
        Sign-ins and changes per day, last {days.length} days
      </figcaption>

      {/* Legend with totals (identity never by colour alone) */}
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink-2">
        {SERIES.map((s, i) => (
          <span key={s.key} className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm" style={{ background: s.color }} aria-hidden />
            {s.label}
            <span className="font-semibold text-ink tabular">{sums[i].toLocaleString()}</span>
          </span>
        ))}
      </div>

      <svg width={W} height={H} className="block" role="img" aria-hidden onMouseLeave={() => setHover(null)}>
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(i * step)} y2={y(i * step)} stroke="var(--color-line)" strokeDasharray={i === 0 ? undefined : '3 4'} />
            <text x={PAD.left - 8} y={y(i * step) + 4} textAnchor="end" className="fill-ink-3 text-[12px] tabular">
              {i * step}
            </text>
          </g>
        ))}

        {days.map((d, i) => {
          const cx = PAD.left + col * i + col / 2
          const x0 = cx - barW / 2
          const active = hover === i
          const dim = hover !== null && !active
          const hSign = d.sign_ins === 0 ? 0 : Math.max(2, y(0) - y(d.sign_ins))
          const hChange = d.changes === 0 ? 0 : Math.max(2, y(0) - y(d.changes))
          const signTop = y(0) - hSign
          const changeTop = signTop - (hSign > 0 && hChange > 0 ? GAP : 0) - hChange
          const r = Math.min(4, barW / 2)
          const rounded = (x: number, yTop: number, h: number, color: string) => {
            const rr = Math.min(r, h)
            return <path d={`M${x},${yTop + h} V${yTop + rr} Q${x},${yTop} ${x + rr},${yTop} H${x + barW - rr} Q${x + barW},${yTop} ${x + barW},${yTop + rr} V${yTop + h} Z`} fill={color} opacity={dim ? 0.45 : 1} pointerEvents="none" />
          }
          return (
            <g key={d.date}>
              <rect x={PAD.left + col * i} y={PAD.top} width={col} height={plotH} fill="transparent" onMouseEnter={() => setHover(i)} />
              {active && <rect x={PAD.left + col * i + 2} y={PAD.top} width={col - 4} height={plotH} rx={8} fill="var(--color-surface-2)" pointerEvents="none" />}
              {hSign > 0 &&
                (hChange > 0 ? (
                  <rect x={x0} y={signTop} width={barW} height={hSign} fill={SERIES[0].color} opacity={dim ? 0.45 : 1} pointerEvents="none" />
                ) : (
                  rounded(x0, signTop, hSign, SERIES[0].color)
                ))}
              {hChange > 0 && rounded(x0, changeTop, hChange, SERIES[1].color)}
              {i % 2 === (days.length - 1) % 2 && (
                <text x={cx} y={H - 8} textAnchor="middle" className="fill-ink-3 text-[12px]">
                  {dayLabel(d.date, { day: 'numeric', month: 'short' })}
                </text>
              )}
            </g>
          )
        })}
      </svg>

      {hover !== null && (
        <div
          className="pointer-events-none absolute top-8 z-10 w-48 -translate-x-1/2 rounded-xl bg-ink px-3.5 py-2.5 text-sm text-white shadow-float"
          style={{ left: `${Math.min(Math.max(PAD.left + col * hover + col / 2, 100), W - 100)}px` }}
          role="status"
        >
          <p className="font-semibold">{dayLabel(days[hover].date, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
          <dl className="mt-1.5 grid grid-cols-[auto_1fr_auto] items-center gap-x-2 gap-y-1">
            {SERIES.map((s) => (
              <div key={s.key} className="contents">
                <span className="size-2 rounded-sm" style={{ background: s.color }} aria-hidden />
                <dt className="text-white/80">{s.label}</dt>
                <dd className="text-right font-semibold tabular">{days[hover][s.key]}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <table className="sr-only">
        <caption>Sign-ins and changes per day</caption>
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
