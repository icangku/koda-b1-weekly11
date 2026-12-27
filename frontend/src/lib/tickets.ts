import type {
  ApprovalRequest,
  ApprovalStatus,
  Ticket,
  TicketPriority,
  TicketStatus,
} from '../types'

export const UNASSIGNED = 'Unassigned'

export const approvalStatus = (
  ticket: Ticket,
): ApprovalStatus | 'NOT_REQUIRED' => ticket.approval?.status ?? 'NOT_REQUIRED'

export const canDecide = (ticket: Ticket) =>
  ticket.status === 'OPEN' && ticket.approval?.status === 'PENDING'

/** True for an open ticket that has the approval it needs. */
export const canAssign = (ticket: Ticket) =>
  ticket.status === 'OPEN' &&
  (!ticket.approval || ticket.approval.status === 'APPROVED')

/** What a mobile card shows. */
export interface TicketSummary {
  ticketNumber: string
  title: string
  category: string
  status: TicketStatus
  approval: ApprovalStatus | 'NOT_REQUIRED'
  priority: TicketPriority
  /** Assignee of a ticket, or requester of an approval request. */
  person: string
}

export const ticketSummary = (ticket: Ticket): TicketSummary => ({
  ticketNumber: ticket.ticketNumber,
  title: ticket.title,
  category: ticket.categoryName,
  status: ticket.status,
  approval: approvalStatus(ticket),
  priority: ticket.priority,
  person: ticket.assigneeName ?? UNASSIGNED,
})

export const requestSummary = (request: ApprovalRequest): TicketSummary => ({
  ticketNumber: request.ticketNumber,
  title: request.ticketTitle,
  category: request.categoryName,
  status: request.ticketStatus,
  approval: request.status,
  priority: request.priority,
  person: request.requestedByName,
})
