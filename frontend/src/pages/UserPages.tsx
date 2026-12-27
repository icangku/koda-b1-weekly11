import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { setRoles as saveRoles, setUserActive } from '../api/admin'
import { ROLES, useUser } from '../auth/authContext'
import { Avatar } from '../components/Avatar'
import { BackLink } from '../components/BackLink'
import { ActiveBadge, RoleBadge } from '../components/Badge'
import { Banner } from '../components/Banner'
import { Button, ButtonLink } from '../components/Button'
import { Card } from '../components/Card'
import { DataTable } from '../components/DataTable'
import { ConfirmDialog } from '../components/Dialog'
import { SelectField } from '../components/Field'
import { FilterBar } from '../components/FilterBar'
import { PageHeader } from '../components/PageHeader'
import { useRefresh, useTeams, useUsers } from '../hooks/queries'
import { useGo } from '../hooks/useGo'
import { ROLE_LABEL } from '../lib/labels'
import type { Role, User } from '../types'

const ACTIVE_OPTIONS = { active: 'Active', inactive: 'Inactive' }

export function UsersPage() {
  const users = useUsers()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')

  const query = search.trim().toLowerCase()
  const visible = users.data?.filter(
    (user) =>
      (!role || user.roles.includes(role as Role)) &&
      (!status || user.isActive === (status === 'active')) &&
      `${user.fullName} ${user.username} ${user.email}`
        .toLowerCase()
        .includes(query),
  )

  return (
    <>
      <PageHeader
        title="User Management"
        subtitle="Manage employee accounts and role access."
      />
      <FilterBar
        search={search}
        placeholder="Search name, username, or email"
        onSearch={setSearch}
        onReset={() => {
          setSearch('')
          setRole('')
          setStatus('')
        }}
      >
        <SelectField
          size="sm"
          label="Role"
          fieldClassName="w-[168px]"
          placeholder="All roles"
          options={ROLE_LABEL}
          value={role}
          onChange={(event) => setRole(event.target.value)}
        />
        <SelectField
          size="sm"
          label="Account status"
          fieldClassName="w-[168px]"
          placeholder="All statuses"
          options={ACTIVE_OPTIONS}
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        />
      </FilterBar>
      <DataTable
        label="Users"
        variant="admin"
        rows={visible}
        query={users}
        rowKey={(user) => user.id}
        empty="No users match your search or filters."
        noun={visible?.length === 1 ? 'user' : 'users'}
        columns={[
          {
            header: 'Name',
            width: 172,
            cell: (user) => <PersonCell name={user.fullName} />,
          },
          { header: 'Username', width: 110, cell: (user) => user.username },
          {
            header: 'Employee no.',
            width: 111,
            cell: (user) => user.employeeNumber,
          },
          {
            header: 'Email',
            width: 225,
            cell: (user) => (
              <span className="block truncate pr-2">{user.email}</span>
            ),
          },
          {
            header: 'Roles',
            width: 172,
            cell: (user) => (
              <span className="flex flex-wrap gap-1 py-1">
                {user.roles.map((item) => (
                  <RoleBadge key={item} value={item} />
                ))}
              </span>
            ),
          },
          {
            header: 'Status',
            width: 110,
            cell: (user) => <ActiveBadge active={user.isActive} />,
          },
          {
            header: 'Action',
            cell: (user) => (
              <ButtonLink
                variant="ghost"
                href={`#/users/${user.id}`}
                aria-label={`View detail of ${user.fullName}`}
              >
                View detail
              </ButtonLink>
            ),
          },
        ]}
      />
    </>
  )
}

export function PersonCell({ name }: { name: string }) {
  return (
    <span className="flex min-w-0 items-center gap-[7px]">
      <Avatar name={name} />
      <span className="truncate font-semibold text-ink">{name}</span>
    </span>
  )
}

const listRoles = (roles: Role[]) =>
  new Intl.ListFormat('en', { type: 'conjunction' }).format(
    roles.map((role) => ROLE_LABEL[role]),
  )

// The order used in the design's checklist.
const ROLE_ORDER = ROLES.toReversed()

export function UserDetailPage({ account }: { account: User }) {
  const { user } = useUser()
  const { redirect } = useGo()
  const refresh = useRefresh()
  const allTeams = useTeams()
  // Set right after roles were saved.
  const saved = useSearchParams()[0].get('saved') === 'roles'
  const [roles, setRoles] = useState(account.roles)
  const [dialog, setDialog] = useState<'roles' | 'active' | null>(null)
  const path = `/users/${account.id}`
  // Administrators can't lock themselves out of their own account.
  const isSelf = account.id === user.id
  const changed = ROLES.some(
    (role) => roles.includes(role) !== account.roles.includes(role),
  )
  const teams = allTeams.data
    ?.filter((team) =>
      team.members.some(
        (member) => member.userId === account.id && member.isActive,
      ),
    )
    .map((team) => team.name)
    .join(', ')
  const details = [
    ['Full name', account.fullName],
    ['Username', account.username],
    ['Employee number', account.employeeNumber],
    ['Email', account.email],
    ['Support team', teams === undefined ? '…' : teams || 'None'],
  ]

  function toggle(role: Role) {
    setRoles(
      ROLE_ORDER.filter((item) =>
        item === role ? !roles.includes(item) : roles.includes(item),
      ),
    )
    if (saved) redirect(path)
  }

  return (
    <>
      <div className="flex flex-col gap-[21px]">
        <BackLink href="#/users" label="Back to User Management" />
        <PageHeader
          title={account.fullName}
          subtitle={`Employee account · ${account.employeeNumber}`}
          action={
            !isSelf && (
              <Button variant="secondary" onClick={() => setDialog('active')}>
                {account.isActive ? 'Deactivate' : 'Activate'}
              </Button>
            )
          }
        />
      </div>
      {saved && !changed && (
        <Banner tone="success" title="Roles updated">
          {account.fullName} now has {listRoles(account.roles)}{' '}
          {account.roles.length === 1 ? 'role' : 'roles'}. The change applies the
          next time they sign in.
        </Banner>
      )}
      <div className="grid items-start gap-[18px] xl:grid-cols-[minmax(0,460fr)_minmax(0,650fr)]">
        <Card className="flex flex-col gap-[18px] p-5">
          <div className="flex items-center gap-3">
            <Avatar name={account.fullName} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <h2 className="truncate text-xl/7 font-semibold">
                {account.fullName}
              </h2>
              <p className="text-[13px]/[19px] text-secondary">
                Employee record
              </p>
            </div>
            <ActiveBadge active={account.isActive} />
          </div>
          <dl className="flex flex-col gap-[18px] border-t border-line pt-[18px] text-sm/5">
            {details.map(([label, value]) => (
              <div key={label} className="flex gap-3">
                <dt className="flex-1 text-[13px]/5 text-secondary">{label}</dt>
                <dd className="min-w-0 font-medium wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card className="p-5">
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setDialog('roles')
            }}
            className="flex flex-col gap-[15px]"
          >
            <div className="flex flex-col gap-0.5">
              <h2 className="text-lg/[26px] font-semibold">Assigned roles</h2>
              <p className="text-[13px]/[19px] text-secondary">
                A user can hold multiple roles. Changes affect account access.
              </p>
            </div>
            {ROLE_ORDER.map((role) => {
              const checked = roles.includes(role)
              return (
                <label
                  key={role}
                  className={`flex h-[50px] cursor-pointer items-center gap-2.5 rounded-lg border border-line px-3 text-sm/5 font-medium has-disabled:cursor-not-allowed ${checked ? 'bg-primary-soft' : 'bg-surface hover:bg-subtle'}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={isSelf && role === 'ADMIN'}
                    onChange={() => toggle(role)}
                    className="size-4 accent-primary"
                  />
                  {ROLE_LABEL[role]}
                </label>
              )
            })}
            {roles.length === 0 && (
              <p role="alert" className="text-xs/[17px] text-danger">
                Select at least one role.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                disabled={!changed}
                onClick={() => setRoles(account.roles)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!changed || roles.length === 0}>
                Save Roles
              </Button>
            </div>
          </form>
        </Card>
      </div>

      {dialog === 'roles' && (
        <ConfirmDialog
          admin
          title="Confirm role changes"
          description="Verify the permissions being granted before saving."
          cancelLabel="Cancel"
          submitLabel="Confirm and Save"
          onClose={() => setDialog(null)}
          onConfirm={async () => {
            await saveRoles(account.id, roles)
            await refresh('users')
            setDialog(null)
            redirect(path, { saved: 'roles' })
          }}
        >
          <PersonLine account={account} />
          <Banner
            tone="warning"
            infoIcon
            title="Access changes take effect at the next sign-in"
          >
            Confirm only changes approved for this account.
          </Banner>
          <Banner tone="info" title="Proposed roles">
            {roles.map((role) => ROLE_LABEL[role]).join(', ')}
          </Banner>
        </ConfirmDialog>
      )}
      {dialog === 'active' && (
        <ConfirmDialog
          admin
          title={
            account.isActive
              ? 'Deactivate user account?'
              : 'Activate user account?'
          }
          description={
            account.isActive
              ? `Deactivate ${account.fullName}’s account without deleting historical records.`
              : `Restore ${account.fullName}’s ability to sign in under assigned permissions.`
          }
          cancelLabel="Cancel"
          submitLabel={account.isActive ? 'Deactivate' : 'Activate'}
          danger={account.isActive}
          onClose={() => setDialog(null)}
          onConfirm={async () => {
            await setUserActive(account.id, !account.isActive)
            await refresh('users')
            setDialog(null)
            if (saved) redirect(path)
          }}
        >
          {account.isActive && (
            <Banner tone="warning" infoIcon title="Sign-in will be disabled">
              Existing ticket and audit relationships are retained.
            </Banner>
          )}
        </ConfirmDialog>
      )}
    </>
  )
}

function PersonLine({ account }: { account: User }) {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar name={account.fullName} />
      <p className="text-sm/5 font-semibold">
        {account.fullName} · {account.employeeNumber}
      </p>
    </div>
  )
}
