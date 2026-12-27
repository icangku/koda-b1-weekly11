import type { ApprovalRequest, Page, TicketApproval } from '../types'
import { api, download, type Query } from './client'

export const getApprovals = (query: Query) =>
  api.get<Page<ApprovalRequest>>('/approvals', query)

export const approve = ({ id, version }: TicketApproval) =>
  api.post(`/approvals/${id}/approve`, { version })

export const reject = ({ id, version }: TicketApproval, reason: string) =>
  api.post(`/approvals/${id}/reject`, { version, reason })

export const exportApprovals = (query: Query) =>
  download('/approvals/export', query)
