import { Link } from 'react-router'

function ErrorPage({ code, title, body, inApp }: { code: string; title: string; body: string; inApp: boolean }) {
  return (
    <div className={inApp ? 'py-10' : 'flex min-h-dvh items-center bg-paper px-4 sm:px-8'}>
      <div className="max-w-[32rem] lg:ml-[8.333%]">
        <p className="figure text-3xl text-ink-3">{code}</p>
        <h1 className="rule-double mt-2 pb-3 font-serif text-2xl font-medium tracking-[-0.02em]">{title}</h1>
        <p className="mt-4 text-ink-2">{body}</p>
        <Link to="/" className="mt-6 inline-flex text-accent hover:underline">
          Return to the overview
        </Link>
      </div>
    </div>
  )
}

export function Forbidden() {
  return (
    <ErrorPage
      inApp
      code="403"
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
      title="No page at this address"
      body="The link may be mistyped, or the page may have moved. Check the address, or start again from the overview."
    />
  )
}
