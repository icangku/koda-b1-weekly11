import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { LoadingPage } from '../pages/LoadingPage'
import { StatusPage } from '../pages/StatusPage'
import { StatusScreen } from '../layouts/StatusScreen'
import type { Role } from '../types'
import { useAuth } from './authContext'

/** Pages for signed-in accounts only. */
export function RequireAuth() {
  const { status, retry } = useAuth()
  const { pathname, search } = useLocation()
  const from = `${pathname}${search}`
  const signIn = `/sign-in${from === '/' ? '' : `?from=${encodeURIComponent(from)}`}`

  switch (status) {
    case 'signedIn':
      return <Outlet />
    case 'signedOut':
      return <Navigate to={signIn} replace />
    case 'expired':
      return (
        <div className="max-lg:p-4">
          <StatusPage status="expired" href={`#${signIn}`} />
        </div>
      )
    case 'failed':
      return (
        <div className="max-lg:p-4">
          <StatusPage status="offline" onAction={retry} />
        </div>
      )
    case 'loading':
      return (
        <main className="flex flex-col gap-6 p-4 lg:p-8">
          <LoadingPage />
        </main>
      )
  }
}

/** Pages of certain workspaces. The backend checks access to the data itself. */
export function RequireRole({ roles }: { roles: Role[] }) {
  const { role } = useAuth()
  return roles.includes(role) ? (
    <Outlet />
  ) : (
    <StatusScreen status="forbidden" />
  )
}

/** Sign-in and registration; continues to the app once signed in. */
export function SignedOutOnly() {
  const { status } = useAuth()
  const [params] = useSearchParams()
  if (status === 'signedOut' || status === 'expired') return <Outlet />
  const from = params.get('from')
  return <Navigate to={from?.startsWith('/') ? from : '/'} replace />
}
