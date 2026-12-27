import type {
  ApprovalStatus,
  Role,
  TicketPriority,
  TicketStatus,
  TicketType,
} from '../types'

export const STATUS_LABEL: Record<TicketStatus, string> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  PENDING: 'On Hold',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  CANCELLED: 'Cancelled',
}

export const APPROVAL_LABEL: Record<
  ApprovalStatus | 'NOT_REQUIRED',
  string
> = {
  PENDING: 'Awaiting Approval',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  NOT_REQUIRED: 'Not Required',
}

export const PRIORITY_LABEL: Record<TicketPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
}

export const TYPE_LABEL: Record<TicketType, string> = {
  INCIDENT: 'Incident',
  SERVICE_REQUEST: 'Service Request',
}

export const ROLE_LABEL: Record<Role, string> = {
  REQUESTER: 'Requester',
  AGENT: 'Agent',
  SUPERVISOR: 'Supervisor',
  ADMIN: 'Admin',
}

const ACTION_LABEL: Record<string, string> = {
  STARTED: 'In Progress',
  HELD: 'On Hold',
  ASSIGNED: 'Agent Assigned',
  REASSIGNED: 'Agent Reassigned',
}

/** Name of a history or audit action, e.g. "TICKET_ASSIGNED". */
export const actionLabel = (action: string) =>
  ACTION_LABEL[action] ??
  action
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')

export const DATE_RANGES = {
  '1': 'Today',
  '7': 'Last 7 days',
  '30': 'Last 30 days',
}
