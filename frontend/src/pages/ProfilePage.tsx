import { Avatar } from '../components/Avatar'
import { Banner } from '../components/Banner'
import { RoleBadge } from '../components/Badge'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { PageHeader } from '../components/PageHeader'
import { useAuth, useUser } from '../auth/authContext'
import { useAction } from '../hooks/useAction'

export function ProfilePage() {
  const { user } = useUser()
  const { signOut } = useAuth()
  const { run, pending, error } = useAction()
  const details = [
    ['Full name', user.fullName],
    ['Username', user.username],
    ['Employee number', user.employeeNumber],
    ['Email', user.email],
  ]

  return (
    <>
      <PageHeader
        title="My Profile"
        subtitle="Your account information and access."
        action={
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => void run(signOut)}
          >
            Logout
          </Button>
        }
      />
      {error && <Banner tone="danger">{error}</Banner>}
      <Card className="flex flex-col gap-5 p-4 lg:p-6">
        <div className="flex items-center gap-3">
          <Avatar name={user.fullName} />
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="text-xl/7 font-semibold wrap-anywhere">
              {user.fullName}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {user.roles.map((role) => (
                <RoleBadge key={role} value={role} />
              ))}
            </div>
          </div>
        </div>
        <dl className="grid gap-x-5 gap-y-4 lg:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label} className="flex min-w-0 flex-col gap-1.5">
              <dt className="text-[13px]/[19px] font-medium">{label}</dt>
              <dd className="min-h-[46px] rounded-lg border border-line bg-field p-3 text-sm/5 wrap-anywhere text-muted">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  )
}
