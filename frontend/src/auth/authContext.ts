import { createContext, use } from 'react'
import type { Role, User } from '../types'

/** Most privileged first: this is the workspace an account opens in. */
export const ROLES: Role[] = ['ADMIN', 'SUPERVISOR', 'AGENT', 'REQUESTER']

export interface Auth {
  status: 'signedOut' | 'expired' | 'loading' | 'failed' | 'signedIn'
  user: User | null
  role: Role
  signIn: (username: string, password: string) => Promise<void>
  /** Fails when the backend can't be reached: only it can delete the cookie. */
  signOut: () => Promise<void>
  switchRole: (role: Role) => void
  /** Loads the account again after a connection error. */
  retry: () => void
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth() {
  const auth = use(AuthContext)
  if (!auth) throw new Error('useAuth needs an AuthProvider')
  return auth
}

/** The signed-in account, for pages behind RequireAuth. */
export function useUser() {
  const { user, role } = useAuth()
  if (!user) throw new Error('useUser needs a signed-in user')
  return { user, role }
}
