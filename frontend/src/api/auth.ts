import type { User } from '../types'
import { api } from './client'

/** The backend returns the employee number as `employeeName`. */
type CurrentUser = Omit<User, 'employeeNumber'> & { employeeName: string }

const toUser = ({ employeeName, ...user }: CurrentUser): User => ({
  ...user,
  employeeNumber: employeeName,
})

export async function login(username: string, password: string) {
  // The response also holds the token, but the browser uses the HttpOnly cookie.
  const { expiresIn, user } = await api.post<{
    /** Seconds. */
    expiresIn: number
    user: CurrentUser
  }>('/auth/login', { username, password })
  return {
    expiresAt: Date.now() + expiresIn * 1000,
    user: toUser(user),
  }
}

export const logout = () => api.post('/auth/logout')

export interface Registration {
  fullName: string
  employeeNumber: string
  username: string
  email: string
  password: string
}

export const register = (values: Registration) =>
  api.post('/auth/register', values)

export const getCurrentUser = async () =>
  toUser(await api.get<CurrentUser>('/auth/me'))
