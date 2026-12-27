import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { getCurrentUser, login, logout } from '../api/auth'
import { AuthContext, ROLES, type Auth } from './authContext'
import {
  getSession,
  saveSession,
  setExpiredHandler,
  watchSession,
  type Session,
} from './session'

const ME = ['me']
const MAX_TIMEOUT = 2 ** 31 - 1

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [session, setSession] = useState(getSession)
  const [expired, setExpired] = useState(false)

  const change = useCallback((next: Session | null) => {
    saveSession(next)
    setSession(next)
  }, [])

  const end = useCallback(
    (isExpired: boolean) => {
      change(null)
      setExpired(isExpired)
      // The next person on this device must not see this account's data.
      queryClient.clear()
    },
    [change, queryClient],
  )

  useEffect(() => {
    setExpiredHandler(() => end(true))
    return () => setExpiredHandler(() => {})
  }, [end])

  const userId = session?.userId
  useEffect(
    () =>
      watchSession((next) => {
        setSession(next)
        setExpired(false)
        if (next?.userId !== userId) queryClient.clear()
      }),
    [userId, queryClient],
  )

  useEffect(() => {
    if (!session) return
    const timer = setTimeout(
      () => end(true),
      Math.min(session.expiresAt - Date.now(), MAX_TIMEOUT),
    )
    return () => clearTimeout(timer)
  }, [session, end])

  const { data, isError, refetch } = useQuery({
    queryKey: ME,
    queryFn: getCurrentUser,
    enabled: Boolean(session),
    staleTime: Infinity,
  })

  const auth = useMemo((): Auth => {
    const user = session ? (data ?? null) : null
    const signedOut = expired ? 'expired' : 'signedOut'
    const loading = isError ? 'failed' : 'loading'
    const role =
      user && session?.role && user.roles.includes(session.role)
        ? session.role
        : (ROLES.find((item) => user?.roles.includes(item)) ?? 'REQUESTER')
    return {
      status: user ? 'signedIn' : session ? loading : signedOut,
      user,
      role,
      async signIn(username, password) {
        const { user: account, ...next } = await login(username, password)
        queryClient.setQueryData(ME, account)
        setExpired(false)
        change({ ...next, userId: account.id })
      },
      async signOut() {
        await logout()
        void navigate('/sign-in')
        end(false)
      },
      switchRole: (next) => session && change({ ...session, role: next }),
      retry: () => void refetch(),
    }
  }, [session, expired, data, isError, refetch, queryClient, navigate, change, end])

  return <AuthContext value={auth}>{children}</AuthContext>
}
