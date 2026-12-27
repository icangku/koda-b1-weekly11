import type {
  AuditEvent,
  Category,
  MemberRole,
  MyTeam,
  Page,
  Role,
  Team,
  TeamMember,
  User,
} from '../types'
import { api, type Query } from './client'

// --- Users ---
export const getUsers = () => api.get<User[]>('/admin/users')

export const setRoles = (id: number, roleCodes: Role[]) =>
  api.put<User>(`/admin/users/${id}/roles`, { roleCodes })

export const setUserActive = (id: number, active: boolean) =>
  api.patch<User>(`/admin/users/${id}/status`, { active })

// --- Teams ---
export const getMyTeams = () => api.get<MyTeam[]>('/support-teams/mine')

export const getTeamMembers = (teamId: number) =>
  api.get<TeamMember[]>(`/support-teams/${teamId}/members`)

export async function getTeams(): Promise<Team[]> {
  const teams = await api.get<Omit<Team, 'members'>[]>('/admin/teams')
  return Promise.all(
    teams.map(async (team) => ({
      ...team,
      members: await getTeamMembers(team.id),
    })),
  )
}

/** Codes are required by the API, but the design has no field for them. */
const toCode = (name: string) =>
  name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 30) || 'NEW'

export async function saveTeam(
  team: Team | undefined,
  values: Pick<Team, 'name' | 'description' | 'isActive'>,
) {
  const { isActive, ...rest } = values
  const body = { ...rest, code: team?.code ?? toCode(values.name) }
  const saved = team
    ? await api.put<Team>(`/admin/teams/${team.id}`, body)
    : await api.post<Team>('/admin/teams', body)
  if (saved.isActive !== isActive)
    await api.patch(`/admin/teams/${saved.id}/status`, { active: isActive })
  return saved.id
}

export const addTeamMember = (
  teamId: number,
  userId: number,
  memberRole: MemberRole,
) => api.post(`/admin/teams/${teamId}/members`, { userId, memberRole })

export const setMemberActive = (
  teamId: number,
  userId: number,
  active: boolean,
) => api.patch(`/admin/teams/${teamId}/members/${userId}/status`, { active })

// --- Categories ---
export const getCategories = () => api.get<Category[]>('/categories')

export function saveCategory(
  category: Category | undefined,
  values: Pick<
    Category,
    'name' | 'description' | 'supportTeamId' | 'requiresApproval' | 'isActive'
  >,
) {
  const body = { ...values, code: category?.code ?? toCode(values.name) }
  return category
    ? api.put<Category>(`/categories/${category.id}`, body)
    : api.post<Category>('/categories', body)
}

// --- Audit logs ---
export const getAuditLogs = (query: Query) =>
  api.get<Page<AuditEvent>>('/admin/audit-logs', query)
