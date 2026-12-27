import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  getAuditLogs,
  getCategories,
  getMyTeams,
  getTeamMembers,
  getTeams,
  getUsers,
} from '../api/admin'
import { getApprovals } from '../api/approvals'
import type { Query } from '../api/client'
import { getNotifications, getUnreadCount } from '../api/notifications'
import {
  getTicketDetails,
  getTickets,
  type TicketQuery,
} from '../api/tickets'
import { useUser } from '../auth/authContext'
import type { Role } from '../types'

/** The part of the tickets that belongs to a workspace. */
const VIEW: Record<Role, TicketQuery['view']> = {
  REQUESTER: 'REQUESTED',
  AGENT: 'ASSIGNED',
  SUPERVISOR: 'SUPERVISED',
  ADMIN: undefined,
}

/** Tickets of the current workspace. */
export function useTickets(query: TicketQuery, enabled = true) {
  const { role } = useUser()
  const params = { ...query, view: VIEW[role] }
  return useQuery({
    queryKey: ['tickets', 'list', params],
    queryFn: () => getTickets(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/** Number of tickets of the current workspace that match the filters. */
export const useTicketCount = (query: TicketQuery) =>
  useTickets({ ...query, size: 1 }).data?.totalItems

export const useTicketDetails = (id: string) =>
  useQuery({
    queryKey: ['tickets', 'detail', id],
    queryFn: () => getTicketDetails(id),
  })

export const useApprovals = (query: Query, enabled = true) =>
  useQuery({
    queryKey: ['approvals', query],
    queryFn: () => getApprovals(query),
    placeholderData: keepPreviousData,
    enabled,
  })

export const useNotifications = (query: Query) =>
  useQuery({
    queryKey: ['notifications', 'list', query],
    queryFn: () => getNotifications(query),
    placeholderData: keepPreviousData,
  })

export const useUnreadCount = () =>
  useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: getUnreadCount,
    refetchInterval: 30_000,
  }).data ?? 0

export const useCategories = () =>
  useQuery({ queryKey: ['categories'], queryFn: getCategories })

/** Teams that the signed-in supervisor is responsible for. */
export function useSupervisedTeams() {
  const { role } = useUser()
  const { data = [] } = useQuery({
    queryKey: ['teams', 'mine'],
    queryFn: getMyTeams,
    enabled: role === 'SUPERVISOR',
  })
  return data.filter((team) => team.memberRole === 'SUPERVISOR')
}

export const useTeamMembers = (teamId: number) =>
  useQuery({
    queryKey: ['teams', 'members', teamId],
    queryFn: () => getTeamMembers(teamId),
  })

/** All teams with their members (Admin only). */
export const useTeams = () =>
  useQuery({ queryKey: ['teams', 'all'], queryFn: getTeams })

/** Teams, with members, that the account may report on. */
export function useReportTeams() {
  const { role } = useUser()
  return (
    useQuery({
      queryKey: ['teams', 'report', role],
      queryFn: async () => {
        if (role === 'ADMIN') return getTeams()
        const teams = (await getMyTeams()).filter(
          (team) => team.memberRole === 'SUPERVISOR',
        )
        return Promise.all(
          teams.map(async (team) => ({
            ...team,
            members: await getTeamMembers(team.id),
          })),
        )
      },
    }).data ?? []
  )
}

/** All accounts (Admin only). */
export const useUsers = () =>
  useQuery({ queryKey: ['users'], queryFn: getUsers })

export const useAuditLogs = (query: Query) =>
  useQuery({
    queryKey: ['audit', query],
    queryFn: () => getAuditLogs(query),
    placeholderData: keepPreviousData,
  })

type Resource =
  | 'tickets'
  | 'approvals'
  | 'notifications'
  | 'categories'
  | 'teams'
  | 'users'

/** Loads changed data again; resolves once the open page shows it. */
export function useRefresh() {
  const queryClient = useQueryClient()
  return (...resources: Resource[]) =>
    Promise.all(
      resources.map((name) =>
        queryClient.invalidateQueries({ queryKey: [name] }),
      ),
    )
}

/** Refreshes also after a failure, since that may mean the ticket changed. */
export function useTicketChange() {
  const refresh = useRefresh()
  return async <T>(request: () => Promise<T>) => {
    try {
      return await request()
    } finally {
      await refresh('tickets', 'approvals', 'notifications')
    }
  }
}
