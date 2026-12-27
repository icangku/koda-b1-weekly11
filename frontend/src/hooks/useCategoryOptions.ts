import { useCategories, useSupervisedTeams } from './queries'
import { useUser } from '../auth/authContext'

/** Categories for a filter; supervisors only get those of their teams. */
export function useCategoryOptions() {
  const { role } = useUser()
  const { data = [] } = useCategories()
  const teams = useSupervisedTeams()
  return Object.fromEntries(
    data
      .filter(
        (category) =>
          role !== 'SUPERVISOR' ||
          teams.some((team) => team.id === category.supportTeamId),
      )
      .map((category) => [category.id, category.name]),
  )
}
