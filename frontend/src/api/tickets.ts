import type {
  Attachment,
  Comment,
  HistoryEntry,
  Page,
  Ticket,
  TicketDetails,
  TicketPriority,
  TicketType,
} from '../types'
import { api, download, type Query } from './client'

export interface TicketQuery extends Query {
  /** Part of the tickets to list; every visible ticket when left out. */
  view?: 'REQUESTED' | 'ASSIGNED' | 'SUPERVISED'
  page?: number
  size?: number
}

export const getTickets = (query: TicketQuery) =>
  api.get<Page<Ticket>>('/tickets', query)

const roleOf = (authorId: number, ticket: Ticket) => {
  if (authorId === ticket.requesterId) return 'Requester'
  return authorId === ticket.assigneeId ? 'Agent' : 'Support Team'
}

export async function getTicketDetails(id: string): Promise<TicketDetails> {
  const path = `/tickets/${encodeURIComponent(id)}`
  const [ticket, comments, attachments, history] = await Promise.all([
    api.get<Ticket>(path),
    api.get<Comment[]>(`${path}/comments`),
    api.get<Attachment[]>(`${path}/attachments`),
    api.get<HistoryEntry[]>(`${path}/histories`),
  ])
  return {
    ...ticket,
    attachments: attachments.filter((file) => file.commentId === null),
    messages: comments.map((comment) => ({
      ...comment,
      authorRole: roleOf(comment.authorId, ticket),
      attachments: attachments.filter((file) => file.commentId === comment.id),
    })),
    history,
  }
}

export interface NewTicket {
  title: string
  description: string
  categoryId: number
  ticketType: TicketType
  priority: TicketPriority
}

export const createTicket = (ticket: NewTicket) =>
  api.post<Ticket>('/tickets', ticket)

export type TicketAction =
  | 'start'
  | 'hold'
  | 'continue'
  | 'resolve'
  | 'reopen'
  | 'confirm'
  | 'cancel'

/** The version makes the backend refuse a change to an outdated ticket. */
export const changeTicket = (
  { id, version }: Ticket,
  action: TicketAction,
  reason?: string,
) => api.post<Ticket>(`/tickets/${id}/${action}`, { version, reason })

export const assignTicket = ({ id, version }: Ticket, assigneeId: number) =>
  api.post<Ticket>(`/tickets/${id}/assign`, { version, assigneeId })

export const addComment = (id: number, content: string, isInternal: boolean) =>
  api.post<Comment>(`/tickets/${id}/comments`, { content, isInternal })

export function uploadAttachment(id: number, file: File, commentId?: number) {
  const form = new FormData()
  form.set('file', file)
  if (commentId) form.set('commentId', String(commentId))
  return api.post<Attachment>(`/tickets/${id}/attachments`, form)
}

export const downloadAttachment = (file: Attachment) =>
  download(
    `/tickets/${file.ticketId}/attachments/${file.id}/download`,
    undefined,
    file.originalFilename,
  )

export const exportTickets = (query: Query) =>
  download('/tickets/export', query)
