import { useAuth } from '../auth/AuthProvider'
import { cx } from '../lib/cx'

/** The college crest on a white disc with a fine green ring: reads clearly on the deep green panels. */
export function Seal({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const { institution } = useAuth()
  const box = size === 'lg' ? 'size-40 p-4 sm:size-44' : size === 'sm' ? 'size-11 p-1' : 'size-16 p-1.5'
  return (
    <div className={cx('shrink-0 rounded-full bg-white ring-4 ring-white/15 ring-offset-0', box, className)}>
      <img src={institution.logo_path || '/crest.png'} alt={`${institution.name} crest`} className="size-full object-contain" />
    </div>
  )
}
