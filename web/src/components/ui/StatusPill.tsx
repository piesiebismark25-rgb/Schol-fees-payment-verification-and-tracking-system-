import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'

export type StatusTone = 'success' | 'warning' | 'danger' | 'info'

const tones: Record<StatusTone, { pill: string; dot: string }> = {
  success: { pill: 'bg-success-soft text-success', dot: 'bg-success' },
  warning: { pill: 'bg-warn-soft text-warn', dot: 'bg-warn' },
  danger: { pill: 'bg-danger-soft text-danger', dot: 'bg-danger' },
  info: { pill: 'bg-info-soft text-info', dot: 'bg-ink-3' },
}

/** Status label: tinted background, dot and text, never colour alone. */
export function StatusPill({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return (
    <span className={cx('inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap', tones[tone].pill)}>
      <span className={cx('size-1.5 rounded-full', tones[tone].dot)} aria-hidden />
      {children}
    </span>
  )
}
