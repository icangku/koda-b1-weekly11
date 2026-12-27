import { ListFilter, Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useUser } from '../auth/authContext'
import { Button, ButtonLink } from '../components/Button'
import { Card } from '../components/Card'
import { Pager } from '../components/DataTable'
import { SearchInput, SelectField, TextField } from '../components/Field'
import { FilterSelect } from '../components/FilterSelect'
import { Icon } from '../components/Icon'
import { LoadState } from '../components/LoadState'
import { BackLink } from '../components/BackLink'
import { PageHeader } from '../components/PageHeader'
import { TeamTicketTable } from '../components/TeamTicketTable'
import { TicketCard } from '../components/TicketCard'
import { TicketTable } from '../components/TicketTable'
import { useSupervisedTeams } from '../hooks/queries'
import { useCategoryOptions } from '../hooks/useCategoryOptions'
import { useDebounced } from '../hooks/useDebounced'
import { useGo } from '../hooks/useGo'
import { useTicketList } from '../hooks/useTicketList'
import { daysAgo } from '../lib/format'
import { useIsMobile } from '../lib/hooks'
import {
  APPROVAL_LABEL,
  DATE_RANGES,
  PRIORITY_LABEL,
  STATUS_LABEL,
  TYPE_LABEL,
} from '../lib/labels'
import { href } from '../lib/router'
import { ticketSummary } from '../lib/tickets'

/** Filters live in the URL so that links, tabs and the mobile page share them. */
type Filters = Partial<
  Record<
    'status' | 'approval' | 'priority' | 'type' | 'category' | 'team' | 'range',
    string
  >
>

function useFilters(): Filters {
  const [params] = useSearchParams()
  return Object.fromEntries(params)
}

const toQuery = (filters: Filters, search: string) => {
  const unassigned = filters.status === 'UNASSIGNED'
  return {
    search,
    status: unassigned ? 'OPEN' : filters.status,
    unassigned: unassigned || undefined,
    approvalStatus: filters.approval,
    priority: filters.priority,
    ticketType: filters.type,
    categoryId: filters.category,
    supportTeamId: filters.team,
    createdFrom: daysAgo(filters.range),
  }
}

const COPY = {
  REQUESTER: {
    title: 'My Tickets',
    subtitle: 'Find and track requests you’ve submitted.',
    mobile: 'Track the tickets you’ve raised.',
  },
  AGENT: {
    title: 'My Assigned Tickets',
    subtitle: 'Review and manage the requests assigned to you.',
    mobile: 'Tickets assigned to you.',
  },
  SUPERVISOR: {
    title: 'Team Tickets',
    subtitle:
      'Review ticket status and assign eligible members of your support team.',
    mobile: 'Tickets in your support team.',
  },
}

export function TicketListPage() {
  const isMobile = useIsMobile()
  const { role } = useUser()
  const { redirect } = useGo()
  const filters = useFilters()
  const teams = useSupervisedTeams()
  const categories = useCategoryOptions()
  const [search, setSearch] = useState('')
  const [showMore, setShowMore] = useState(false)
  const copy = COPY[role === 'ADMIN' ? 'SUPERVISOR' : role]
  const list = useTicketList(toQuery(filters, useDebounced(search)))
  const set = (key: keyof Filters) => (value: string) =>
    redirect('/tickets', { ...filters, [key]: value })

  if (isMobile) {
    const active = Object.values(filters).filter(Boolean).length
    return (
      <>
        <PageHeader title={copy.title} subtitle={copy.mobile} />
        {role === 'REQUESTER' && (
          <ButtonLink href="#/tickets/new">Create Ticket</ButtonLink>
        )}
        {(role !== 'AGENT' || active > 0) && (
          <div className="flex items-end gap-2">
            <TextField
              label="Search"
              type="search"
              placeholder="Ticket number or title"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              fieldClassName="flex-1"
            />
            <ButtonLink
              variant="secondary"
              href={href('/tickets/filters', filters)}
            >
              Filters{active > 0 && ` (${active})`}
            </ButtonLink>
          </div>
        )}
        <LoadState query={list.query} />
        {list.tickets?.map((ticket) => (
          <TicketCard
            key={ticket.id}
            summary={ticketSummary(ticket)}
            href={`#/tickets/${ticket.id}`}
          />
        ))}
        <Pager paging={list.paging} />
        {list.tickets?.length === 0 && (
          <Card className="p-4 text-[13px]/[18px] text-secondary">
            No tickets here.{' '}
            <a href="#/tickets" className="font-semibold text-primary">
              View all tickets
            </a>
          </Card>
        )}
      </>
    )
  }

  const supervisor = role === 'SUPERVISOR'
  const tabs: [string, string][] = [
    ['', 'All'],
    ...Object.entries(STATUS_LABEL),
    ...(supervisor ? [['UNASSIGNED', 'Unassigned'] as [string, string]] : []),
  ]
  const current = filters.status ?? ''
  const tabList = (
    <nav
      aria-label="Ticket status"
      className={`flex flex-wrap ${supervisor ? 'gap-[7px]' : 'gap-2'}`}
    >
      {tabs.map(([value, label]) => (
        <a
          key={value}
          href={href('/tickets', { ...filters, status: value })}
          aria-current={value === current ? 'true' : undefined}
          className={`${supervisor ? 'rounded-md px-[9px] py-[5px] text-[11px]/4 font-semibold' : 'rounded-lg px-2.5 py-1.5 text-[13px]/[19px] font-medium'} ${
            value === current
              ? 'bg-primary-soft text-primary'
              : `hover:bg-subtle ${supervisor ? 'text-gray' : 'text-muted'}`
          }`}
        >
          {label}
        </a>
      ))}
    </nav>
  )
  const more = showMore && (
    <div className="flex items-center justify-end gap-2">
      {supervisor && (
        <FilterSelect
          label="Priority"
          value={filters.priority ?? ''}
          options={PRIORITY_LABEL}
          onChange={set('priority')}
        />
      )}
      {!supervisor && (
        <FilterSelect
          label="Category"
          value={filters.category ?? ''}
          options={categories}
          onChange={set('category')}
        />
      )}
      <FilterSelect
        label="Ticket type"
        value={filters.type ?? ''}
        options={TYPE_LABEL}
        onChange={set('type')}
      />
      <Button
        variant="ghost"
        onClick={() => {
          setSearch('')
          redirect('/tickets')
        }}
      >
        Clear filters
      </Button>
    </div>
  )

  if (supervisor) {
    return (
      <>
        <PageHeader
          eyebrow={`${teams.map((team) => team.name).join(', ') || 'No team'} / Team queue`}
          title={copy.title}
          subtitle={copy.subtitle}
        />
        <Card
          aria-label="Search and filters"
          className="flex flex-col gap-3 p-4"
        >
          <div className="flex items-center gap-2.5">
            <SearchInput
              label="Search team tickets"
              placeholder="Search team tickets…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-[45px] flex-1"
            />
            <FilterSelect
              size="sm"
              label="Category"
              value={filters.category ?? ''}
              options={categories}
              onChange={set('category')}
            />
            <FilterSelect
              size="sm"
              label="Team"
              value={filters.team ?? ''}
              options={Object.fromEntries(
                teams.map((team) => [team.id, team.name]),
              )}
              onChange={set('team')}
            />
            <FilterSelect
              size="sm"
              label="Date range"
              value={filters.range ?? ''}
              options={DATE_RANGES}
              onChange={set('range')}
            />
            <button
              type="button"
              aria-expanded={showMore}
              onClick={() => setShowMore(!showMore)}
              className="rounded-lg border border-line px-[11px] py-2.5 text-[13px]/5 font-medium whitespace-pre text-gray hover:bg-subtle"
            >
              {'Filters  ⌄'}
            </button>
          </div>
          {tabList}
          {more}
        </Card>
        <TeamTicketTable {...list} />
      </>
    )
  }

  const requester = role === 'REQUESTER'
  return (
    <>
      <PageHeader
        title={copy.title}
        subtitle={copy.subtitle}
        action={
          requester && (
            <ButtonLink href="#/tickets/new">
              <Icon as={Plus} />
              Create Ticket
            </ButtonLink>
          )
        }
      />
      <Card aria-label="Search and filters" className="flex flex-col gap-3 p-3.5">
        {tabList}
        <div className="flex items-center gap-2">
          <SearchInput
            label="Search by ticket number or title"
            placeholder="Search by ticket number or title"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-[41px] flex-1"
          />
          <FilterSelect
            label="Approval status"
            value={filters.approval ?? ''}
            options={APPROVAL_LABEL}
            onChange={set('approval')}
          />
          <FilterSelect
            label="Priority"
            value={filters.priority ?? ''}
            options={PRIORITY_LABEL}
            onChange={set('priority')}
          />
          <Button
            variant="secondary"
            aria-expanded={showMore}
            onClick={() => setShowMore(!showMore)}
          >
            {requester && <Icon as={ListFilter} className="text-primary" />}
            Filters
          </Button>
        </div>
        {more}
      </Card>
      <TicketTable
        title={requester ? 'All your tickets' : 'Your assigned tickets'}
        subtitle={
          requester
            ? 'Updates on tickets you submitted.'
            : 'Only tickets assigned to your account.'
        }
        {...list}
      />
    </>
  )
}

/** Mobile page with the filters that sit above the list on desktop. */
export function TicketFiltersPage() {
  const { role } = useUser()
  const { go } = useGo()
  const filters = useFilters()
  const categories = useCategoryOptions()
  const [draft, setDraft] = useState(filters)
  const field = (key: keyof Filters) => ({
    value: draft[key] ?? '',
    onChange: (event: { target: { value: string } }) =>
      setDraft({ ...draft, [key]: event.target.value }),
  })

  return (
    <>
      <BackLink
        href={href('/tickets', filters)}
        label={COPY[role === 'ADMIN' ? 'SUPERVISOR' : role].title}
      />
      <PageHeader
        title="Ticket Filters"
        subtitle="Narrow your results by status, category or priority."
      />
      <form
        onSubmit={(event) => {
          event.preventDefault()
          go('/tickets', draft)
        }}
        className="flex flex-col gap-4"
      >
        <Card className="flex flex-col gap-3 p-4">
          <SelectField
            label="Ticket Status"
            placeholder="All statuses"
            options={STATUS_LABEL}
            {...field('status')}
          />
          <SelectField
            label="Approval Status"
            placeholder="All approval states"
            options={APPROVAL_LABEL}
            {...field('approval')}
          />
          <SelectField
            label="Category"
            placeholder="Any category"
            options={categories}
            {...field('category')}
          />
          <SelectField
            label="Priority"
            placeholder="Any priority"
            options={PRIORITY_LABEL}
            {...field('priority')}
          />
        </Card>
        <Button type="submit">Apply Filters</Button>
        <ButtonLink variant="secondary" href="#/tickets">
          Clear Filters
        </ButtonLink>
      </form>
    </>
  )
}
