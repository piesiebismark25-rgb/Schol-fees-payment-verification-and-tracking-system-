import { useAuth } from '../auth/AuthProvider'
import { cx } from '../lib/cx'

/**
 * Crest + institution name set in bold capitals beside a thin green rule,
 * the way Ghanaian universities sign their websites and documents.
 */
export function InstitutionMark({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const { institution } = useAuth()
  return (
    <div className={cx('flex min-w-0 items-center gap-3', className)}>
      <img
        src={institution.logo_path || '/crest.png'}
        alt=""
        className={cx('shrink-0 object-contain', size === 'lg' ? 'size-16' : size === 'sm' ? 'size-9' : 'size-11')}
      />
      <span className={cx('w-0.5 shrink-0 bg-accent', size === 'sm' ? 'h-7' : 'h-9')} aria-hidden />
      <div className="min-w-0 leading-[1.2]">
        <p
          className={cx(
            'font-display font-bold text-accent uppercase',
            size === 'lg' ? 'text-md' : size === 'sm' ? 'line-clamp-2 text-xs' : 'line-clamp-2 text-sm',
          )}
        >
          {institution.name}
        </p>
        <p className="mt-0.5 font-display text-xs font-semibold text-ink-3">Accounts Office · Fees Verification</p>
      </div>
    </div>
  )
}
