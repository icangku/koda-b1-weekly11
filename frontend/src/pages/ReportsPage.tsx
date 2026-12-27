import { Download, LoaderCircle, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { exportApprovals } from '../api/approvals'
import { errorMessage, type Query } from '../api/client'
import { exportTickets } from '../api/tickets'
import { useUser } from '../auth/authContext'
import { BackLink } from '../components/BackLink'
import { ApprovalBadge, PriorityBadge, StatusBadge } from '../components/Badge'
import { Banner, Callout } from '../components/Banner'
import { Button, ButtonLink } from '../components/Button'
import { Card } from '../components/Card'
import { DataTable, Pager, type Column } from '../components/DataTable'
import { SelectField, TextField } from '../components/Field'
import { Icon } from '../components/Icon'
import { LoadState } from '../components/LoadState'
import { PageHeader, SectionHeader } from '../components/PageHeader'
import { TicketCard } from '../components/TicketCard'
import { useApprovals, useReportTeams, useTickets } from '../hooks/queries'
import { useCategoryOptions } from '../hooks/useCategoryOptions'
import { useGo } from '../hooks/useGo'
import { usePaging } from '../hooks/usePaging'
import {
  dayEnd,
  dayStart,
  formatShortDate,
  formatTime,
  plural,
} from '../lib/format'
import { useIsMobile } from '../lib/hooks'
import {
  APPROVAL_LABEL,
  PRIORITY_LABEL,
  STATUS_LABEL,
  TYPE_LABEL,
} from '../lib/labels'
import { requestSummary, ticketSummary, UNASSIGNED } from '../lib/tickets'
import type { ApprovalRequest, Ticket } from '../types'

export type ReportType = 'ticket' | 'approval'

const NO_FILTERS = {
  status: '',
  type: '',
  priority: '',
  category: '',
  team: '',
  assignee: '',
  from: '',
  to: '',
}
type Filters = typeof NO_FILTERS

type ExportState =
  | { status: 'idle' | 'exporting' }
  | { status: 'failed'; reason: string }
  | { status: 'ready'; fileName: string }

const day = (iso: string | null) =>
  iso ? `${formatShortDate(iso)} · ${formatTime(iso)}` : '—'

const ticketColumn = <T,>(
  width: number,
  of: (row: T) => { id: number; ticketNumber: string },
): Column<T> => ({
  header: 'Ticket',
  width,
  cell(row) {
    const { id, ticketNumber } = of(row)
    return (
      <a
        href={`#/tickets/${id}`}
        className="font-semibold whitespace-nowrap text-primary hover:underline"
      >
        {ticketNumber}
      </a>
    )
  },
})

const TICKET_COLUMNS: Column<Ticket>[] = [
  ticketColumn(178, (ticket) => ticket),
  {
    header: 'Title',
    width: 178,
    cell: (ticket) => <span className="line-clamp-2 pr-2">{ticket.title}</span>,
  },
  { header: 'Category', width: 115, cell: (ticket) => ticket.categoryName },
  {
    header: 'Priority',
    width: 83,
    cell: (ticket) => <PriorityBadge value={ticket.priority} />,
  },
  {
    header: 'Ticket status',
    width: 107,
    cell: (ticket) => <StatusBadge value={ticket.status} />,
  },
  { header: 'Team', width: 92, cell: (ticket) => ticket.supportTeamName },
  {
    header: 'Assignee',
    width: 94,
    cell: (ticket) => ticket.assigneeName ?? UNASSIGNED,
  },
  { header: 'Created', width: 94, cell: (ticket) => day(ticket.createdAt) },
  { header: 'Resolved', width: 94, cell: (ticket) => day(ticket.resolvedAt) },
  { header: 'Closed', cell: (ticket) => day(ticket.closedAt) },
]

const APPROVAL_COLUMNS: Column<ApprovalRequest>[] = [
  ticketColumn(173, ({ ticketId, ticketNumber }) => ({
    id: ticketId,
    ticketNumber,
  })),
  {
    header: 'Requester',
    width: 109,
    cell: (request) => request.requestedByName,
  },
  {
    header: 'Approval status',
    width: 160,
    cell: (request) => <ApprovalBadge value={request.status} />,
  },
  {
    header: 'Requested',
    width: 135,
    cell: (request) => day(request.requestedAt),
  },
  {
    header: 'Decided by',
    width: 116,
    cell: (request) => request.decidedByName ?? '—',
  },
  {
    header: 'Decided at',
    width: 135,
    cell: (request) => day(request.decidedAt),
  },
  {
    header: 'Rejection reason',
    cell: (request) => (
      <span className="line-clamp-2 pr-2">
        {request.rejectionReason ?? '—'}
      </span>
    ),
  },
]

interface Props {
  report: ReportType
  /** Mobile shows a separate page after an export. */
  exported: boolean
}

/** Mounted once per report type, so switching tabs starts with clean filters. */
export function ReportsPage({ report, exported }: Props) {
  const isMobile = useIsMobile()
  const { role } = useUser()
  const { go } = useGo()
  const teams = useReportTeams()
  const categories = useCategoryOptions()
  const [draft, setDraft] = useState(NO_FILTERS)
  const [applied, setApplied] = useState(NO_FILTERS)
  const [exportState, setExportState] = useState<ExportState>({
    status: 'idle',
  })

  const isTicketReport = report === 'ticket'
  // Mobile has no Apply button, so its filters take effect at once.
  const filters = isMobile ? draft : applied
  // The preview and the export send the same filters, so they match.
  const common = {
    status: filters.status,
    categoryId: filters.category,
    supportTeamId: filters.team,
  }
  const query: Query = isTicketReport
    ? {
        ...common,
        ticketType: filters.type,
        priority: filters.priority,
        assigneeId: filters.assignee,
        createdFrom: dayStart(filters.from),
        createdTo: dayEnd(filters.to),
      }
    : {
        ...common,
        requestedFrom: dayStart(filters.from),
        requestedTo: dayEnd(filters.to),
      }
  const { page, size, paging: pagingFor } = usePaging(query)
  const tickets = useTickets({ ...query, page, size }, isTicketReport)
  const requests = useApprovals({ ...query, page, size }, !isTicketReport)
  const list = isTicketReport ? tickets : requests
  const total = list.data?.totalItems ?? 0
  const paging = pagingFor(total)

  async function exportCsv() {
    setExportState({ status: 'exporting' })
    try {
      const fileName = isTicketReport
        ? await exportTickets(query)
        : await exportApprovals(query)
      setExportState({ status: 'ready', fileName })
      if (isMobile) go('/reports/export', { type: report })
    } catch (error) {
      setExportState({ status: 'failed', reason: errorMessage(error) })
    }
  }

  const exporting = exportState.status === 'exporting'
  const exportButton = (
    <Button aria-disabled={exporting} onClick={exporting ? undefined : exportCsv}>
      <span className={exporting ? 'motion-safe:animate-spin' : ''}>
        <Icon as={exporting ? LoaderCircle : Download} />
      </span>
      {exporting ? 'Exporting…' : 'Export CSV'}
    </Button>
  )
  const failed = exportState.status === 'failed' && (
    <Banner
      tone="danger"
      title="Export failed"
      action={
        <Button
          variant="secondary"
          onClick={exportCsv}
          className="max-lg:hidden"
        >
          <Icon as={Download} className="text-primary" />
          Retry export
        </Button>
      }
    >
      {exportState.reason} Your filters are unchanged.
    </Banner>
  )

  const field = (key: keyof Filters) => ({
    value: draft[key],
    onChange: (event: { target: { value: string } }) =>
      setDraft({ ...draft, [key]: event.target.value }),
  })
  const statusOptions: Record<string, string> = isTicketReport
    ? STATUS_LABEL
    : {
        PENDING: APPROVAL_LABEL.PENDING,
        APPROVED: APPROVAL_LABEL.APPROVED,
        REJECTED: APPROVAL_LABEL.REJECTED,
      }
  const dateLabel = isTicketReport ? 'Created Date' : 'Requested Date'
  const teamNames = Object.fromEntries(teams.map((team) => [team.id, team.name]))
  const allTeams =
    role === 'ADMIN' ? 'All teams' : Object.values(teamNames).join(', ')
  const scope = teamNames[filters.team] ?? (allTeams || 'No team')
  const tabs = [
    { label: 'Ticket Report', href: '#/reports', current: isTicketReport },
    {
      label: 'Approval Report',
      href: '#/reports?type=approval',
      current: !isTicketReport,
    },
  ]

  if (isMobile) {
    if (exported && exportState.status === 'ready') {
      const back = `#/reports${isTicketReport ? '' : '?type=approval'}`
      return (
        <>
          <BackLink href={back} label="Reports" />
          <PageHeader title="CSV Export" subtitle="Your filtered report." />
          <Callout tone="info" title="CSV download requested">
            The export includes all records matching your filters and
            permissions.
          </Callout>
          <ButtonLink href={back}>Back to Reports</ButtonLink>
        </>
      )
    }
    return (
      <>
        <PageHeader
          title="Reports"
          subtitle="Preview and export filtered records."
        />
        <nav aria-label="Report type" className="flex gap-2">
          {tabs.map(({ label, href, current }) => (
            <ButtonLink
              key={href}
              href={href}
              variant={current ? 'primary' : 'secondary'}
              aria-current={current ? 'page' : undefined}
            >
              {label}
            </ButtonLink>
          ))}
        </nav>
        <Card className="flex flex-col gap-3 p-4">
          <p className="text-[11px]/[15px] font-semibold text-primary">
            ACTIVE SCOPE
          </p>
          <h2 className="text-[15px]/[21px] font-semibold">
            {role === 'ADMIN' ? 'Authorized scope' : scope}
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <TextField
              label={`${dateLabel} · From`}
              type="date"
              max={draft.to || undefined}
              {...field('from')}
            />
            <TextField
              label={`${dateLabel} · To`}
              type="date"
              min={draft.from || undefined}
              {...field('to')}
            />
          </div>
          <SelectField
            label={isTicketReport ? 'Ticket Status' : 'Approval Status'}
            placeholder="All statuses"
            options={statusOptions}
            {...field('status')}
          />
        </Card>
        {failed}
        {exportButton}
        <p className="text-xs/[17px] text-secondary">
          Exports include all records matching your current filters.
        </p>
        <Card className="flex flex-col gap-3 p-4">
          <h2 className="text-[15px]/[22px] font-semibold">Preview</h2>
          <LoadState query={list} />
          {isTicketReport
            ? tickets.data?.items.map((ticket) => (
                <TicketCard key={ticket.id} summary={ticketSummary(ticket)} />
              ))
            : requests.data?.items.map((request) => (
                <TicketCard
                  key={request.id}
                  summary={requestSummary(request)}
                />
              ))}
          <Pager paging={paging} />
          {list.data?.items.length === 0 && (
            <p className="text-[13px]/[18px] text-secondary">
              No records match your filters.
            </p>
          )}
        </Card>
      </>
    )
  }

  const table = {
    label: 'Report preview',
    variant: 'admin',
    query: list,
    paging,
    empty: 'No records match your filters.',
    noun: plural(total, 'record'),
  } as const
  const preview = isTicketReport ? (
    <DataTable
      {...table}
      rows={tickets.data?.items}
      rowKey={(ticket) => ticket.id}
      columns={TICKET_COLUMNS}
    />
  ) : (
    <DataTable
      {...table}
      rows={requests.data?.items}
      rowKey={(request) => request.id}
      columns={APPROVAL_COLUMNS}
    />
  )

  const assignees = Object.fromEntries(
    teams
      .flatMap((team) => team.members)
      .filter((member) => member.memberRole === 'AGENT')
      .map((member) => [member.userId, member.fullName]),
  )
  const teamField = (
    <SelectField
      size="sm"
      label="Support team"
      placeholder="All teams"
      options={teamNames}
      {...field('team')}
    />
  )
  const categoryField = (
    <SelectField
      size="sm"
      label="Category"
      placeholder="All categories"
      options={categories}
      {...field('category')}
    />
  )
  const statusField = (
    <SelectField
      size="sm"
      label={isTicketReport ? 'Ticket status' : 'Approval status'}
      placeholder="All statuses"
      options={statusOptions}
      {...field('status')}
    />
  )

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        eyebrow="Reporting workspace"
        title="Reports"
        subtitle="Review and export ticket and approval records."
        action={exportButton}
      />
      <nav
        aria-label="Report type"
        className="flex gap-[22px] border-b border-line pb-[18px]"
      >
        {tabs.map(({ label, href, current }) => (
          <a
            key={href}
            href={href}
            aria-current={current ? 'page' : undefined}
            className={`border-b-2 pb-2 text-sm/5 font-semibold ${current ? 'border-primary text-primary' : 'border-transparent text-secondary hover:text-ink'}`}
          >
            {label}
          </a>
        ))}
      </nav>
      <p className="flex items-center gap-2.5 rounded-lg bg-primary-soft px-3 py-[11px] text-[13px]/5 font-medium">
        <Icon as={ShieldCheck} className="text-primary" />
        <span className="font-semibold text-primary">Report scope</span>
        <span className="flex-1">{scope} · Authorized teams only</span>
        <span className="text-xs/[17px] text-gray">WIB (UTC+7)</span>
      </p>
      {failed}
      {exportState.status === 'ready' && (
        <Banner tone="success" title="CSV ready">
          {isTicketReport ? 'Ticket' : 'Approval'} report is ready:{' '}
          {exportState.fileName}.
        </Banner>
      )}
      <Card>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            setApplied(draft)
            setExportState({ status: 'idle' })
          }}
          className="flex flex-col gap-3.5 p-4"
        >
          <h2 className="text-lg/[26px] font-semibold">Filters</h2>
          {isTicketReport ? (
            <div className="grid grid-cols-3 gap-2.5 xl:grid-cols-6">
              {statusField}
              <SelectField
                size="sm"
                label="Ticket type"
                placeholder="All types"
                options={TYPE_LABEL}
                {...field('type')}
              />
              <SelectField
                size="sm"
                label="Priority"
                placeholder="All priorities"
                options={PRIORITY_LABEL}
                {...field('priority')}
              />
              {categoryField}
              {teamField}
              <SelectField
                size="sm"
                label="Assignee"
                placeholder="All assignees"
                options={assignees}
                {...field('assignee')}
              />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5">
              {statusField}
              {categoryField}
              {teamField}
            </div>
          )}
          <div className="flex items-end gap-3">
            <TextField
              size="sm"
              type="date"
              label={`${dateLabel} · From`}
              max={draft.to || undefined}
              fieldClassName="w-[230px]"
              {...field('from')}
            />
            <TextField
              size="sm"
              type="date"
              label={`${dateLabel} · To`}
              min={draft.from || undefined}
              fieldClassName="w-[230px]"
              {...field('to')}
            />
            <Button
              variant="ghost"
              className="ml-auto"
              onClick={() => {
                setDraft(NO_FILTERS)
                setApplied(NO_FILTERS)
                setExportState({ status: 'idle' })
              }}
            >
              Reset
            </Button>
            <Button type="submit" variant="secondary">
              Apply Filters
            </Button>
          </div>
        </form>
      </Card>
      <SectionHeader
        title="Report preview"
        subtitle="Exports include all records matching your current filters."
        action={
          <p role="status" className="text-[13px]/[19px] font-medium text-gray">
            {list.data && `${total} matching ${plural(total, 'record')}`}
          </p>
        }
      />
      {preview}
    </div>
  )
}
