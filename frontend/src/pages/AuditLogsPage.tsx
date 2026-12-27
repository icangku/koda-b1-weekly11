import { useState } from 'react'
import { AuditTable } from '../components/AuditTable'
import { SelectField } from '../components/Field'
import { FilterBar } from '../components/FilterBar'
import { PageHeader, SectionHeader } from '../components/PageHeader'
import { useAuditLogs, useUsers } from '../hooks/queries'
import { useDebounced } from '../hooks/useDebounced'
import { usePaging } from '../hooks/usePaging'
import { daysAgo } from '../lib/format'
import { actionLabel, DATE_RANGES } from '../lib/labels'

const NO_FILTERS = { action: '', entityType: '', actor: '', range: '' }

// The values of the backend's AuditAction.
const ACTIONS = Object.fromEntries(
  [
    'LOGIN_SUCCESS',
    'LOGIN_FAILED',
    'USER_ROLE_CHANGED',
    'USER_ACTIVATED',
    'USER_DEACTIVATED',
    'SUPPORT_TEAM_CHANGED',
    'CATEGORY_CREATED',
    'CATEGORY_UPDATED',
    'TICKET_ASSIGNED',
    'TICKET_REASSIGNED',
    'TICKET_STATUS_CHANGED',
    'APPROVAL_APPROVED',
    'APPROVAL_REJECTED',
    'REPORT_EXPORT_REQUESTED',
  ].map((action) => [action, actionLabel(action)]),
)

const ENTITY_TYPES = Object.fromEntries(
  [
    'CATEGORY',
    'REPORT',
    'SUPPORT_TEAM',
    'TICKET',
    'TICKET_APPROVAL',
    'USER',
  ].map((type) => [type, type]),
)

export function AuditLogsPage() {
  const { data: users = [] } = useUsers()
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState(NO_FILTERS)
  const query = {
    search: useDebounced(search),
    action: filters.action,
    entityType: filters.entityType,
    actorId: filters.actor,
    createdFrom: daysAgo(filters.range),
  }
  const { page, size, paging } = usePaging(query)
  const list = useAuditLogs({ ...query, page, size })
  const field = (key: keyof typeof NO_FILTERS) => ({
    size: 'sm' as const,
    value: filters[key],
    onChange: (event: { target: { value: string } }) =>
      setFilters({ ...filters, [key]: event.target.value }),
  })

  return (
    <>
      <PageHeader
        eyebrow="System activity"
        title="Audit Logs"
        subtitle="Review read-only system events in chronological order."
      />
      <FilterBar
        search={search}
        placeholder="Search action, actor, or entity"
        onSearch={setSearch}
        onReset={() => {
          setSearch('')
          setFilters(NO_FILTERS)
        }}
      >
        <SelectField
          label="Action"
          fieldClassName="w-[146px]"
          placeholder="All actions"
          options={ACTIONS}
          {...field('action')}
        />
        <SelectField
          label="Entity type"
          fieldClassName="w-[132px]"
          placeholder="All entities"
          options={ENTITY_TYPES}
          {...field('entityType')}
        />
        <SelectField
          label="Actor"
          fieldClassName="w-[115px]"
          placeholder="All actors"
          options={Object.fromEntries(
            users.map((user) => [user.id, user.fullName]),
          )}
          {...field('actor')}
        />
        <SelectField
          label="Date range"
          fieldClassName="w-[126px]"
          placeholder="Any date"
          options={DATE_RANGES}
          {...field('range')}
        />
      </FilterBar>
      <SectionHeader
        title="System events"
        subtitle="Latest first · Timestamps shown in WIB (UTC+7)."
      />
      <AuditTable
        events={list.data?.items}
        query={list}
        paging={paging(list.data?.totalItems ?? 0)}
      />
    </>
  )
}
