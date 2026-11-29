import { cx } from '../../lib/cx'

const TONES = ['bg-accent-soft text-accent', 'bg-blue-soft text-blue-ink', 'bg-orange-soft text-orange-ink', 'bg-amber-soft text-amber-ink']

/** Initials, ignoring DEMO and honorifics. */
export function initials(name: string): string {
  const parts = name.replace(/^(demo|mr|mrs|ms|dr|prof)\.?\s+/i, '').split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

/** The same person always gets the same tint. */
export function avatarTone(name: string): string {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return TONES[h % TONES.length]
}

export function Avatar({ name, size = 'md', muted = false }: { name: string; size?: 'sm' | 'md' | 'lg'; muted?: boolean }) {
  return (
    <span
      aria-hidden
      className={cx(
        'flex shrink-0 items-center justify-center rounded-full font-bold',
        size === 'sm' ? 'size-8 text-xs' : size === 'lg' ? 'size-16 text-xl' : 'size-10 text-sm',
        muted ? 'bg-surface-2 text-ink-3' : avatarTone(name),
      )}
    >
      {initials(name)}
    </span>
  )
}
