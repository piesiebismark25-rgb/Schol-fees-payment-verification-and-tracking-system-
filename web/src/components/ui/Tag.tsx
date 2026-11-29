import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'

export type TagTone = 'green' | 'blue' | 'orange' | 'amber' | 'red' | 'neutral'

export const tagTones: Record<TagTone, { pill: string; chip: string }> = {
  green: { pill: 'bg-accent-soft text-accent', chip: 'bg-accent-soft text-accent' },
  blue: { pill: 'bg-blue-soft text-blue-ink', chip: 'bg-blue-soft text-blue-ink' },
  orange: { pill: 'bg-orange-soft text-orange-ink', chip: 'bg-orange-soft text-orange-ink' },
  amber: { pill: 'bg-amber-soft text-amber-ink', chip: 'bg-amber-soft text-amber-ink' },
  red: { pill: 'bg-danger-soft text-danger', chip: 'bg-danger-soft text-danger' },
  neutral: { pill: 'bg-surface-2 text-ink-2', chip: 'bg-surface-2 text-ink-2' },
}

/** Category label (not a status): tinted pill, no dot. */
export function Tag({ tone, children }: { tone: TagTone; children: ReactNode }) {
  return <span className={cx('inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold whitespace-nowrap', tagTones[tone].pill)}>{children}</span>
}
