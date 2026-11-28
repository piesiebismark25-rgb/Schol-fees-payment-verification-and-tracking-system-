import { Check } from 'lucide-react'
import { Fragment } from 'react'
import { Alert } from '../../components/ui/Alert'
import { PageHeader } from '../../components/ui/PageHeader'
import { useApi } from '../../lib/useApi'

interface Role {
  slug: string
  name: string
  description: string
  is_staff: boolean
  active_users: number
  permissions: string[]
}
interface Permission {
  slug: string
  module: string
  description: string
}

const MODULE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  users: 'Users and roles',
  settings: 'Settings',
  audit: 'Audit trail',
  academic: 'Academic setup',
  students: 'Students',
  fees: 'Fee structures',
  billing: 'Billing',
  payments: 'Payments and receipts',
  reconciliation: 'Bank reconciliation',
  reports: 'Reports',
  notifications: 'Notices',
  integrations: 'Integrations',
  portal: 'Student portal',
}

export function Roles() {
  const { data, error } = useApi<{ roles: Role[]; permissions: Permission[] }>('/roles')

  const modules = data
    ? data.permissions.reduce<Record<string, Permission[]>>((acc, p) => {
        ;(acc[p.module] ??= []).push(p)
        return acc
      }, {})
    : {}

  return (
    <>
      <PageHeader
        title="Roles"
        description="Each person has one role. The server checks the role's permissions on every action, whatever the screen shows."
      />
      {error && <Alert tone="danger" className="mt-6">{error}</Alert>}

      {data && (
        <>
          <dl className="mt-8 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.roles.map((r) => (
              <div key={r.slug}>
                <dt className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{r.name}</span>
                  <span className="text-sm text-ink-3 tabular">
                    {r.is_staff ? `${r.active_users} active` : 'per student'}
                  </span>
                </dt>
                <dd className="mt-1 text-sm text-ink-2">{r.description}</dd>
              </div>
            ))}
          </dl>

          <div className="relative mt-10 overflow-x-auto rounded-lg border border-line bg-surface">
            <table className="w-full min-w-[56rem] border-collapse text-base">
              <caption className="sr-only">Permissions by role</caption>
              <thead>
                <tr className="border-b border-line bg-surface-2/60">
                  <th scope="col" className="sticky left-0 h-10 bg-surface-2 px-3 text-left text-sm font-medium text-ink-2">
                    Permission
                  </th>
                  {data.roles.map((r) => (
                    <th key={r.slug} scope="col" className="h-10 px-2 text-center text-sm font-medium text-ink-2">
                      {r.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(modules).map(([module, perms]) => (
                  <Fragment key={module}>
                    <tr>
                      <th colSpan={data.roles.length + 1} scope="colgroup" className="border-b border-line bg-paper px-3 pt-4 pb-1.5 text-left text-sm font-medium text-ink">
                        {MODULE_LABELS[module] ?? module}
                      </th>
                    </tr>
                    {perms.map((p) => (
                      <tr key={p.slug} className="border-b border-line last:border-0">
                        <th scope="row" className="sticky left-0 bg-surface px-3 py-2 text-left font-normal text-ink-2">
                          {p.description}
                        </th>
                        {data.roles.map((r) => {
                          const has = r.permissions.includes(p.slug)
                          return (
                            <td key={r.slug} className="px-2 text-center">
                              {has ? (
                                <Check className="mx-auto size-4 text-accent" strokeWidth={2} aria-label="Allowed" />
                              ) : (
                                <span className="text-line-strong" aria-label="Not allowed">–</span>
                              )}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-ink-3">
            Changing what a role may do is a controlled change made by the system developer and recorded in the database migrations.
          </p>
        </>
      )}
    </>
  )
}
