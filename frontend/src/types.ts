// These types describe the JSON of the backend's REST API.
export type TicketStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'PENDING'
  | 'RESOLVED'
  | 'CLOSED'
  | 'CANCELLED'
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type TicketType = 'INCIDENT' | 'SERVICE_REQUEST'
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED'
export type Role = 'REQUESTER' | 'AGENT' | 'SUPERVISOR' | 'ADMIN'
export type MemberRole = 'AGENT' | 'SUPERVISOR'

export interface Page<T> {
  items: T[]
  /** Starts at 1. */
  page: number
  size: number
  totalItems: number
  totalPages: number
}

export interface User {
  id: number
  username: string
  fullName: string
  employeeNumber: string
  email: string
  roles: Role[]
  isActive: boolean
}

export interface MyTeam {
  id: number
  name: string
  isActive: boolean
  memberRole: MemberRole
}

export interface TeamMember {
  userId: number
  username: string
  fullName: string
  memberRole: MemberRole
  isActive: boolean
}

export interface Team {
  id: number
  code: string
  name: string
  description: string | null
  isActive: boolean
  members: TeamMember[]
}

export interface Category {
  id: number
  code: string
  name: string
  description: string | null
  supportTeamId: number
  supportTeamName: string
  requiresApproval: boolean
  isActive: boolean
}

export interface TicketApproval {
  id: number
  status: ApprovalStatus
  rejectionReason: string | null
  decidedByName: string | null
  requestedAt: string
  decidedAt: string | null
  version: number
}

export interface Ticket {
  id: number
  ticketNumber: string
  title: string
  description: string
  requesterId: number
  requesterName: string
  categoryId: number
  categoryName: string
  supportTeamId: number
  supportTeamName: string
  assigneeId: number | null
  assigneeName: string | null
  ticketType: TicketType
  priority: TicketPriority
  status: TicketStatus
  pendingReason: string | null
  resolutionSummary: string | null
  version: number
  resolvedAt: string | null
  closedAt: string | null
  createdAt: string
  updatedAt: string
  /** Null when the ticket doesn't need approval. */
  approval: TicketApproval | null
}

export interface Attachment {
  id: number
  ticketId: number
  /** Null for files that belong to the ticket itself. */
  commentId: number | null
  originalFilename: string
  fileSize: number
}

export interface Comment {
  id: number
  authorId: number
  authorName: string
  content: string
  isInternal: boolean
  createdAt: string
}

export interface HistoryEntry {
  id: number
  actorName: string
  action: string
  createdAt: string
}

export interface Message extends Comment {
  authorRole: string
  attachments: Attachment[]
}

/** A ticket with everything the detail page shows. */
export interface TicketDetails extends Ticket {
  attachments: Attachment[]
  messages: Message[]
  history: HistoryEntry[]
}

export interface ApprovalRequest {
  id: number
  ticketId: number
  ticketNumber: string
  ticketTitle: string
  ticketStatus: TicketStatus
  priority: TicketPriority
  categoryName: string
  supportTeamName: string
  requestedByName: string
  status: ApprovalStatus
  rejectionReason: string | null
  decidedByName: string | null
  requestedAt: string
  decidedAt: string | null
}

export interface AuditEvent {
  id: number
  /** Null for a failed sign-in with an unknown username. */
  actorName: string | null
  action: string
  entityType: string
  entityId: string | null
  createdAt: string
}

export interface Notification {
  id: number
  /** Null when the ticket was deleted. */
  ticketId: number | null
  ticketNumber: string | null
  type: string
  title: string
  message: string
  isRead: boolean
  createdAt: string
}
