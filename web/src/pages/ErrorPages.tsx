import { ArrowLeft, Compass, LayoutDashboard, Lock, type LucideIcon } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button, ButtonLink } from '../components/ui/Button'
import { cx } from '../lib/cx'

function ErrorPage({ code, icon: Icon, tone, title, body, inApp }: { code: string; icon: LucideIcon; tone: 'brand' | 'amber'; title: string; body: string; inApp: boolean }) {
  const navigate = useNavigate()
  const card = (
    <div className="mx-auto flex w-full max-w-[34rem] flex-col items-center rounded-2xl border border-line bg-surface px-6 py-12 text-center shadow-card sm:px-10">
      <span className={cx('flex size-16 items-center justify-center rounded-2xl', tone === 'amber' ? 'bg-amber-soft text-amber-ink' : 'bg-accent-soft text-accent')}>
        <Icon className="size-8" strokeWidth={1.5} aria-hidden />
      </span>
      <p className="figure mt-6 font-display text-[3.5rem] leading-none font-bold text-line-strong" aria-hidden>
        {code}
      </p>
      <h1 className="mt-3 font-display text-xl font-semibold text-ink">{title}</h1>
      <p className="mt-2 max-w-[42ch] text-base text-ink-2">{body}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={() => navigate(-1)} icon={<ArrowLeft className="size-[18px]" strokeWidth={1.75} aria-hidden />}>
          Go back
        </Button>
        <ButtonLink to="/" variant="primary" size="lg" icon={<LayoutDashboard className="size-[18px]" strokeWidth={1.75} aria-hidden />}>
          Open the dashboard
        </ButtonLink>
      </div>
    </div>
  )

  if (inApp) return <div className="py-6 sm:py-12">{card}</div>

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-paper px-4 py-10">
      <div className="flex items-center gap-3">
        <img src="/crest.png" alt="" className="size-11 rounded-full bg-surface p-0.5 shadow-card" />
        <span className="text-left">
          <span className="block font-display text-base font-bold text-ink">KNTC</span>
          <span className="block text-sm text-ink-3">Accounts Office</span>
        </span>
      </div>
      {card}
    </div>
  )
}

export function Forbidden() {
  return (
    <ErrorPage
      inApp
      code="403"
      icon={Lock}
      tone="amber"
      title="Not available for your role"
      body="Your account does not have permission to open this page. If you need it for your work, ask the Head of Accounts or the system administrator to review your role."
    />
  )
}

export function NotFound({ inApp = false }: { inApp?: boolean }) {
  return (
    <ErrorPage
      inApp={inApp}
      code="404"
      icon={Compass}
      tone="brand"
      title="No page at this address"
      body="The link may be mistyped, or the page may have moved. Check the address, or start again from the dashboard."
    />
  )
}
