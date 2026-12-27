import type { Paging } from '../hooks/usePaging'
import { formatShortDate, formatTime } from '../lib/format'
import { approvalStatus, canAssign, UNASSIGNED } from '../lib/tickets'
import type { Ticket } from '../types'
import { ApprovalBadge, PriorityBadge, StatusBadge } from './Badge'
import { DataTable, type Loadable } from './DataTable'

export function TicketCell({
  ticketNumber,
  title,
}: {
  ticketNumber: string
  title: string
}) {
  return (
    <>
      <span className="block text-xs/[17px] font-semibold text-primary">
        {ticketNumber}
      </span>
      <span className="block truncate pr-2 text-sm/5 font-medium text-ink">
        {title}
      </span>
    </>
  )
}

/** Ticket list of the Supervisor workspace. */
export function TeamTicketTable({
  tickets,
  query,
  paging,
}: {
  tickets?: Ticket[]
  query: Loadable
  paging?: Paging
}) {
  return (
    <DataTable
      label="Team tickets"
      variant="team"
      rows={tickets}
      query={query}
      paginated={Boolean(paging)}
      paging={paging}
      rowKey={(ticket) => ticket.id}
      empty="No tickets match your search or filters."
      noun={paging?.total === 1 ? 'ticket' : 'tickets'}
      columns={[
        {
          header: 'Ticket',
          width: 244,
          cell: (ticket) => <TicketCell {...ticket} />,
        },
        { header: 'Category', width: 144, cell: (ticket) => ticket.categoryName },
        {
          header: 'Priority',
          width: 87,
          cell: (ticket) => <PriorityBadge value={ticket.priority} />,
        },
        {
          header: 'Ticket status',
          width: 105,
          cell: (ticket) => <StatusBadge value={ticket.status} />,
        },
        {
          header: 'Approval status',
          width: 150,
          cell: (ticket) => <ApprovalBadge value={approvalStatus(ticket)} />,
        },
        {
          header: 'Assignee',
          width: 94,
          cell: (ticket) => (
            <span className={ticket.assigneeId ? 'text-ink' : ''}>
              {ticket.assigneeName ?? UNASSIGNED}
            </span>
          ),
        },
        {
          header: 'Created at ↓',
          width: 105,
          cell: (ticket) =>
            `${formatShortDate(ticket.createdAt)}, ${formatTime(ticket.createdAt)}`,
        },
        {
          header: 'Action',
          cell: (ticket) => (
            <span className="flex flex-col items-start font-semibold text-primary *:hover:underline">
              <a
                href={`#/tickets/${ticket.id}`}
                aria-label={`View ${ticket.ticketNumber}`}
              >
                View →
              </a>
              {canAssign(ticket) && !ticket.assigneeId && (
                <a
                  href={`#/tickets/${ticket.id}/assign`}
                  aria-label={`Assign ${ticket.ticketNumber}`}
                >
                  Assign
                </a>
              )}
            </span>
          ),
        },
      ]}
    />
  )
}
