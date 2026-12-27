import type { ReactNode } from 'react'
import type { Paging } from '../hooks/usePaging'
import { formatShortDate, formatTime } from '../lib/format'
import { approvalStatus, UNASSIGNED } from '../lib/tickets'
import type { Ticket } from '../types'
import { ApprovalBadge, PriorityBadge, StatusBadge } from './Badge'
import { DataTable, type Column, type Loadable } from './DataTable'

interface Props {
  title: string
  subtitle: string
  tickets?: Ticket[]
  query: Loadable
  /** Left out for a short list without a footer. */
  paging?: Paging
  action?: ReactNode
}

/** Ticket list of the Requester and Agent workspaces. */
export function TicketTable({
  title,
  subtitle,
  tickets,
  query,
  paging,
  action,
}: Props) {
  const columns: Column<Ticket>[] = [
    {
      header: 'Ticket',
      width: 180,
      cell: (ticket) => (
        <a
          href={`#/tickets/${ticket.id}`}
          aria-label={`${ticket.ticketNumber}: ${ticket.title}`}
          className="font-semibold whitespace-nowrap text-primary after:absolute after:inset-0"
        >
          {ticket.ticketNumber}
        </a>
      ),
    },
    {
      header: 'Title',
      width: 180,
      cell: (ticket) => (
        <span className="line-clamp-2 pr-2 font-medium text-ink">
          {ticket.title}
        </span>
      ),
    },
    {
      header: 'Category',
      width: 124,
      cell: (ticket) => <span className="text-ink">{ticket.categoryName}</span>,
    },
    {
      header: 'Priority',
      width: 83,
      cell: (ticket) => <PriorityBadge value={ticket.priority} />,
    },
    {
      header: 'Ticket Status',
      width: 121,
      cell: (ticket) => <StatusBadge value={ticket.status} />,
    },
    {
      header: 'Approval Status',
      width: 148,
      cell: (ticket) => <ApprovalBadge value={approvalStatus(ticket)} />,
    },
    {
      header: 'Assignee',
      width: 114,
      cell: (ticket) => ticket.assigneeName ?? UNASSIGNED,
    },
    {
      header: 'Updated (WIB)',
      cell: (ticket) =>
        `${formatShortDate(ticket.updatedAt)}, ${formatTime(ticket.updatedAt)}`,
    },
  ]

  return (
    <DataTable
      label={title}
      variant="ticket"
      columns={columns}
      rows={tickets}
      query={query}
      paginated={Boolean(paging)}
      paging={paging}
      rowKey={(ticket) => ticket.id}
      empty="No tickets match your search or filters."
      noun=""
      linkedRows
      header={
        <div className="flex items-center gap-[18px] p-5">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h2 className="text-lg/[26px] font-semibold">{title}</h2>
            <p className="text-[13px]/[19px] text-muted">{subtitle}</p>
          </div>
          {action}
        </div>
      }
    />
  )
}
