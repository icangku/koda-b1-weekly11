import { useState } from 'react'
import { addTeamMember, saveTeam, setMemberActive } from '../api/admin'
import { BackLink } from '../components/BackLink'
import { ActiveBadge, RoleBadge } from '../components/Badge'
import { Banner } from '../components/Banner'
import { Button, ButtonLink } from '../components/Button'
import { Card } from '../components/Card'
import { DataTable } from '../components/DataTable'
import { ConfirmDialog, Dialog } from '../components/Dialog'
import {
  SearchInput,
  SelectField,
  SwitchField,
  TextField,
} from '../components/Field'
import { FilterBar } from '../components/FilterBar'
import { LoadState } from '../components/LoadState'
import { PageHeader, SectionHeader } from '../components/PageHeader'
import { useRefresh, useTeams, useUsers } from '../hooks/queries'
import { useAction } from '../hooks/useAction'
import { useGo } from '../hooks/useGo'
import { plural } from '../lib/format'
import { ROLE_LABEL } from '../lib/labels'
import type { MemberRole, Team, TeamMember } from '../types'
import { PersonCell } from './UserPages'

export function TeamsPage() {
  const teams = useTeams()
  const { go } = useGo()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [creating, setCreating] = useState(false)

  const query = search.trim().toLowerCase()
  const visible = teams.data?.filter(
    (team) =>
      (!status || team.isActive === (status === 'active')) &&
      `${team.name} ${team.description ?? ''}`.toLowerCase().includes(query),
  )

  return (
    <>
      <PageHeader
        title="Support Teams"
        subtitle="Manage routing destinations and team membership."
        action={
          <Button onClick={() => setCreating(true)}>
            <span aria-hidden="true">+</span> Create Team
          </Button>
        }
      />
      <FilterBar
        search={search}
        placeholder="Search support teams"
        onSearch={setSearch}
        onReset={() => {
          setSearch('')
          setStatus('')
        }}
      >
        <SelectField
          size="sm"
          label="Team status"
          fieldClassName="w-[168px]"
          placeholder="All statuses"
          options={{ active: 'Active', inactive: 'Inactive' }}
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        />
      </FilterBar>
      <DataTable
        label="Support teams"
        variant="admin"
        rows={visible}
        query={teams}
        rowKey={(team) => team.id}
        empty="No teams match your search or filters."
        noun={visible?.length === 1 ? 'team' : 'teams'}
        columns={[
          {
            header: 'Team name',
            width: 231,
            cell: (team) => (
              <a
                href={`#/teams/${team.id}`}
                className="block truncate pr-2 font-semibold text-primary hover:underline"
              >
                {team.name}
              </a>
            ),
          },
          {
            header: 'Description',
            width: 442,
            cell: (team) => (
              <span className="line-clamp-2 pr-2">
                {team.description || '—'}
              </span>
            ),
          },
          {
            header: 'Members',
            width: 108,
            cell: (team) =>
              team.members.filter((member) => member.isActive).length,
          },
          {
            header: 'Status',
            width: 135,
            cell: (team) => <ActiveBadge active={team.isActive} />,
          },
          {
            header: 'Action',
            cell: (team) => (
              <ButtonLink
                variant="ghost"
                href={`#/teams/${team.id}`}
                aria-label={`View members of ${team.name}`}
              >
                View Members
              </ButtonLink>
            ),
          },
        ]}
      />
      {creating && (
        <TeamDialog
          onClose={() => setCreating(false)}
          onSaved={(id) => go(`/teams/${id}`)}
        />
      )}
    </>
  )
}

export function TeamDetailPage({ team }: { team: Team }) {
  const refresh = useRefresh()
  const { run, pending, error } = useAction()
  const [dialog, setDialog] = useState<'edit' | 'add' | null>(null)
  const [leaving, setLeaving] = useState<TeamMember | null>(null)
  const close = () => setDialog(null)

  const { members } = team
  const count = (role: MemberRole) =>
    members.filter((member) => member.isActive && member.memberRole === role)
      .length
  async function setActive(member: TeamMember, active: boolean) {
    await setMemberActive(team.id, member.userId, active)
    await refresh('teams')
  }
  const supervisors = count('SUPERVISOR')
  const agents = count('AGENT')

  return (
    <>
      <div className="flex flex-col gap-[21px]">
        <BackLink href="#/teams" label="Back to Support Teams" />
        <PageHeader
          title={team.name}
          subtitle={team.description || 'No description.'}
          action={
            <Button variant="secondary" onClick={() => setDialog('edit')}>
              Edit Team
            </Button>
          }
        />
      </div>
      <Card className="flex flex-col gap-2 p-[18px]">
        <div className="flex items-center gap-4">
          <h2 className="text-lg/[26px] font-semibold">Team summary</h2>
          <ActiveBadge active={team.isActive} />
        </div>
        <p className="text-[13px]/[19px] text-secondary">
          {team.isActive
            ? 'Routing is enabled for active categories.'
            : 'Routing is disabled while the team is inactive.'}{' '}
          Team members include {supervisors}{' '}
          {plural(supervisors, 'supervisor')} and {agents}{' '}
          {plural(agents, 'agent')}.
        </p>
      </Card>
      <SectionHeader
        title="Members"
        subtitle="Manage which users can access this team."
        action={
          <Button onClick={() => setDialog('add')}>
            <span aria-hidden="true">+</span> Add Member
          </Button>
        }
      />
      {error && <Banner tone="danger">{error}</Banner>}
      <DataTable
        label="Members"
        variant="admin"
        rows={members}
        rowKey={(member) => member.userId}
        empty="This team has no members yet."
        noun={members.length === 1 ? 'member' : 'members'}
        columns={[
          {
            header: 'Member',
            width: 266,
            cell: (member) => <PersonCell name={member.fullName} />,
          },
          {
            header: 'Role',
            width: 246,
            cell: (member) => <RoleBadge value={member.memberRole} />,
          },
          {
            header: 'Membership status',
            width: 270,
            cell: (member) => <ActiveBadge active={member.isActive} />,
          },
          {
            header: 'Action',
            cell: (member) => (
              <Button
                variant="ghost"
                aria-label={`${member.isActive ? 'Deactivate' : 'Activate'} membership of ${member.fullName}`}
                disabled={pending}
                onClick={() =>
                  member.isActive
                    ? setLeaving(member)
                    : void run(() => setActive(member, true))
                }
              >
                {member.isActive ? 'Deactivate' : 'Activate'}
              </Button>
            ),
          },
        ]}
      />

      {dialog === 'edit' && (
        <TeamDialog team={team} onClose={close} onSaved={close} />
      )}
      {dialog === 'add' && <AddMemberDialog team={team} onClose={close} />}
      {leaving && (
        <ConfirmDialog
          admin
          title="Deactivate membership?"
          description={`${leaving.fullName} will no longer receive new assignments for ${team.name}.`}
          cancelLabel="Cancel"
          submitLabel="Deactivate Membership"
          danger
          onClose={() => setLeaving(null)}
          onConfirm={async () => {
            await setActive(leaving, false)
            setLeaving(null)
          }}
        >
          <Banner tone="warning" infoIcon title="Ticket history stays intact">
            Previous activity remains visible to authorized users.
          </Banner>
        </ConfirmDialog>
      )}
    </>
  )
}

interface TeamDialogProps {
  team?: Team
  onClose: () => void
  onSaved: (id: number) => void
}

function TeamDialog({ team, onClose, onSaved }: TeamDialogProps) {
  const { data: teams = [] } = useTeams()
  const refresh = useRefresh()
  const [name, setName] = useState(team?.name ?? '')
  const [description, setDescription] = useState(team?.description ?? '')
  const [active, setActive] = useState(team?.isActive ?? true)

  const taken = teams.some(
    (item) =>
      item.id !== team?.id &&
      item.name.toLowerCase() === name.trim().toLowerCase(),
  )
  const changed =
    name.trim() !== team?.name ||
    description.trim() !== (team.description ?? '') ||
    active !== team.isActive
  const valid = Boolean(name.trim()) && !taken && changed

  return (
    <Dialog
      admin
      title={team ? 'Edit Support Team' : 'Create Support Team'}
      description="Configure the team that receives routed tickets."
      onClose={onClose}
      onSubmit={async () => {
        if (!valid) return
        const id = await saveTeam(team, {
          name: name.trim(),
          description: description.trim(),
          isActive: active,
        })
        await refresh('teams', 'categories')
        onSaved(id)
      }}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!valid}>
            {team ? 'Save Changes' : 'Create Team'}
          </Button>
        </>
      }
    >
      <TextField
        size="sm"
        label="Team Name"
        required
        maxLength={100}
        placeholder="Enter team name"
        value={name}
        error={taken ? 'A team with this name already exists.' : undefined}
        onChange={(event) => setName(event.target.value)}
      />
      <TextField
        size="sm"
        label="Description"
        maxLength={255}
        placeholder="Optional description"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <SwitchField
        title="Active"
        description="Inactive teams cannot receive new routing or assignments."
        checked={active}
        onChange={setActive}
      />
    </Dialog>
  )
}

function AddMemberDialog({
  team,
  onClose,
}: {
  team: Team
  onClose: () => void
}) {
  const users = useUsers()
  const refresh = useRefresh()
  const [search, setSearch] = useState('')
  const [userId, setUserId] = useState<number | null>(null)
  const [role, setRole] = useState<MemberRole>('AGENT')

  const eligible = (users.data ?? []).filter(
    (user) =>
      user.isActive &&
      (user.roles.includes('AGENT') || user.roles.includes('SUPERVISOR')) &&
      !team.members.some((member) => member.userId === user.id),
  )
  // Someone with both roles needs a choice; others join with the one they have.
  const roles = (['AGENT', 'SUPERVISOR'] as const).filter((item) =>
    eligible.find((user) => user.id === userId)?.roles.includes(item),
  )
  const query = search.trim().toLowerCase()
  const visible = eligible.filter((user) =>
    `${user.fullName} ${user.username}`.toLowerCase().includes(query),
  )

  return (
    <Dialog
      admin
      title="Add Team Member"
      description="Choose an active user with an eligible role."
      onClose={onClose}
      onSubmit={async () => {
        if (!userId) return
        await addTeamMember(
          team.id,
          userId,
          roles.length === 1 ? roles[0] : role,
        )
        await refresh('teams')
        onClose()
      }}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!userId}>
            Add Member
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-1.5">
        <span aria-hidden="true" className="text-xs/[17px] font-semibold">
          User *
        </span>
        <SearchInput
          label="Search eligible users"
          placeholder="Search eligible users"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setUserId(null)
          }}
          className="h-11"
        />
      </div>
      {!users.isSuccess ? (
        <LoadState query={users} />
      ) : eligible.length === 0 ? (
        <Banner tone="info" title="No eligible users">
          The available agents and supervisors are already members of{' '}
          {team.name}.
        </Banner>
      ) : (
        <fieldset className="flex max-h-56 flex-col gap-2 overflow-y-auto">
          <legend className="sr-only">Eligible users</legend>
          {visible.map((user) => (
            <label
              key={user.id}
              className={`flex cursor-pointer items-center gap-2.5 rounded-lg border border-line px-3 py-2.5 text-[13px]/[19px] font-medium ${user.id === userId ? 'bg-primary-soft' : 'hover:bg-subtle'}`}
            >
              <input
                type="radio"
                name="member"
                checked={user.id === userId}
                onChange={() => setUserId(user.id)}
                className="accent-primary"
              />
              <span className="flex-1">{user.fullName}</span>
              <span className="text-secondary">
                {user.roles.map((role) => ROLE_LABEL[role]).join(', ')}
              </span>
            </label>
          ))}
          {visible.length === 0 && (
            <p className="text-[13px]/[19px] text-secondary">
              No eligible users match your search.
            </p>
          )}
        </fieldset>
      )}
      {roles.length > 1 && (
        <SelectField
          size="sm"
          label="Role in this team"
          required
          options={{ AGENT: 'Agent', SUPERVISOR: 'Supervisor' }}
          value={role}
          onChange={(event) => setRole(event.target.value as MemberRole)}
        />
      )}
    </Dialog>
  )
}
