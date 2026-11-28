import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'

type Tone = 'info' | 'success' | 'warn' | 'danger'

const tones: Record<Tone, { box: string; icon: ReactNode }> = {
  info: { box: 'bg-accent-soft text-ink border-accent/20', icon: <Info className="size-4 text-accent" strokeWidth={1.75} /> },
  success: { box: 'bg-success-soft text-ink border-success/25', icon: <CircleCheck className="size-4 text-success" strokeWidth={1.75} /> },
  warn: { box: 'bg-warn-soft text-ink border-warn/25', icon: <TriangleAlert className="size-4 text-warn" strokeWidth={1.75} /> },
  danger: { box: 'bg-danger-soft text-ink border-danger/25', icon: <CircleAlert className="size-4 text-danger" strokeWidth={1.75} /> },
}

export function Alert({ tone = 'info', title, children, className }: { tone?: Tone; title?: string; children?: ReactNode; className?: string }) {
  return (
    <div
      role={tone === 'danger' || tone === 'warn' ? 'alert' : 'status'}
      className={cx('flex gap-2.5 rounded-md border px-3.5 py-3 text-base', tones[tone].box, className)}
    >
      <span className="mt-0.5 shrink-0">{tones[tone].icon}</span>
      <div className="min-w-0">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={cx('text-ink-2', title && 'mt-0.5')}>{children}</div>}
      </div>
    </div>
  )
}
