import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import type { StatusTone } from './StatusPill'

const tones: Record<StatusTone, { box: string; icon: ReactNode }> = {
  success: { box: 'border-success/20 bg-success-soft', icon: <CircleCheck className="size-[18px] text-success" strokeWidth={1.75} /> },
  warning: { box: 'border-warn/20 bg-warn-soft', icon: <TriangleAlert className="size-[18px] text-warn" strokeWidth={1.75} /> },
  danger: { box: 'border-danger/20 bg-danger-soft', icon: <CircleAlert className="size-[18px] text-danger" strokeWidth={1.75} /> },
  info: { box: 'border-line bg-info-soft', icon: <Info className="size-[18px] text-ink-2" strokeWidth={1.75} /> },
}

/**
 * Slim inline page banner: one line, optional action on the right. At most one per page.
 * (Form-level errors keep using <Alert>.)
 */
export function Banner({ tone, children, action, className }: { tone: StatusTone; children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div
      role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
      className={cx('flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-4 py-2.5 text-base text-ink', tones[tone].box, className)}
    >
      <span className="shrink-0" aria-hidden>
        {tones[tone].icon}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
