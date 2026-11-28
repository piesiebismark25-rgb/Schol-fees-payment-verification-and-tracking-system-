import { useAuth } from '../auth/AuthProvider'
import { cx } from '../lib/cx'

/** College crest + name, as configured in settings. */
export function InstitutionMark({ size = 'md', className }: { size?: 'md' | 'lg'; className?: string }) {
  const { institution } = useAuth()
  return (
    <div className={cx('flex items-center gap-3', className)}>
      <img
        src={institution.logo_path || '/logo.png'}
        alt=""
        className={cx('shrink-0 object-contain', size === 'lg' ? 'size-14' : 'size-9')}
      />
      <div className="min-w-0 flex-1 leading-tight">
        <p className={cx('font-serif font-medium text-ink', size === 'lg' ? 'text-lg' : 'line-clamp-2 text-base')}>
          {institution.name}
        </p>
        <p className="text-sm text-ink-3">Accounts Office</p>
      </div>
    </div>
  )
}
