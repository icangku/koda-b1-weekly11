import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, type ReactNode } from 'react'
import {
  HashRouter,
  Outlet,
  Route,
  Routes,
  useLocation,
  useParams,
  useSearchParams,
} from 'react-router'
import { ApiError } from './api/client'
import { useAuth } from './auth/authContext'
import { AuthProvider } from './auth/AuthProvider'
import { RequireAuth, RequireRole, SignedOutOnly } from './auth/guards'
import type { Loadable } from './components/DataTable'
import {
  useCategories,
  useTeams,
  useTicketDetails,
  useUsers,
} from './hooks/queries'
import { AppShell } from './layouts/AppShell'
import { StatusScreen } from './layouts/StatusScreen'
import { ApprovalDetailPage, ApprovalsPage } from './pages/ApprovalPages'
import { AuditLogsPage } from './pages/AuditLogsPage'
import { RegisterPage, SignInPage } from './pages/AuthPages'
import { CategoriesPage } from './pages/CategoriesPage'
import { CreateTicketPage } from './pages/CreateTicketPage'
import { DashboardPage } from './pages/Dashboards'
import { LoadingPage } from './pages/LoadingPage'
import { NotificationsPage } from './pages/NotificationsPage'
import { ProfilePage } from './pages/ProfilePage'
import { ReportsPage } from './pages/ReportsPage'
import { StatusPage } from './pages/StatusPage'
import { TeamDetailPage, TeamsPage } from './pages/TeamPages'
import { TicketDetailPage } from './pages/TicketDetailPage'
import { TicketFiltersPage, TicketListPage } from './pages/TicketListPage'
import { UserDetailPage, UsersPage } from './pages/UserPages'
import type { Role } from './types'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Colleagues change the same tickets, so every page visit loads again.
      staleTime: 500,
      // Trying again only helps when the connection or the server failed.
      retry: (count, error) =>
        count < 1 &&
        error instanceof ApiError &&
        (error.status === 0 || error.status >= 500),
    },
  },
})

const TICKETS_TITLE: Record<Role, string> = {
  REQUESTER: 'My Tickets',
  AGENT: 'My Assigned Tickets',
  SUPERVISOR: 'Team Tickets',
  ADMIN: 'Tickets',
}

const ADMINISTRATION = 'Administration'

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      {/* Without transitions, signing out and leaving the page happen at once. */}
      <HashRouter useTransitions={false}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </HashRouter>
    </QueryClientProvider>
  )
}

function AppRoutes() {
  const { role } = useAuth()
  const tickets = TICKETS_TITLE[role]

  return (
    <Routes>
      <Route element={<SignedOutOnly />}>
        <Route path="/sign-in" element={<SignInPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/registered"
          element={
            <div className="max-lg:p-4">
              <StatusPage status="registered" href="#/sign-in" />
            </div>
          }
        />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<ScrollToTop />}>
          <Route
            path="/"
            element={
              <AppShell
                root={role === 'ADMIN' ? ADMINISTRATION : undefined}
                crumbs={['Dashboard']}
              >
                <DashboardPage />
              </AppShell>
            }
          />
          <Route path="/tickets/:id/:action?" element={<TicketRoute />} />
          <Route
            path="/notifications"
            element={
              <AppShell crumbs={['Notifications']}>
                <NotificationsPage />
              </AppShell>
            }
          />
          <Route
            path="/profile"
            element={
              <AppShell crumbs={['My Profile']}>
                <ProfilePage />
              </AppShell>
            }
          />

          <Route
            element={<RequireRole roles={['REQUESTER', 'AGENT', 'SUPERVISOR']} />}
          >
            <Route
              path="/tickets"
              element={
                <AppShell crumbs={[tickets]}>
                  <TicketListPage />
                </AppShell>
              }
            />
            <Route
              path="/tickets/filters"
              element={
                <AppShell crumbs={[tickets, 'Filters']}>
                  <TicketFiltersPage />
                </AppShell>
              }
            />
          </Route>

          <Route element={<RequireRole roles={['REQUESTER']} />}>
            <Route
              path="/tickets/new"
              element={
                <AppShell crumbs={['Create Ticket']}>
                  <CreateTicketPage />
                </AppShell>
              }
            />
          </Route>

          <Route element={<RequireRole roles={['SUPERVISOR']} />}>
            <Route
              path="/approvals"
              element={
                <AppShell crumbs={['Approval Requests']}>
                  <ApprovalsPage />
                </AppShell>
              }
            />
            <Route path="/approvals/:id/:action?" element={<ApprovalRoute />} />
          </Route>

          <Route element={<RequireRole roles={['SUPERVISOR', 'ADMIN']} />}>
            <Route path="/reports/:step?" element={<ReportsRoute />} />
          </Route>

          <Route element={<RequireRole roles={['ADMIN']} />}>
            <Route
              path="/users"
              element={
                <AppShell root={ADMINISTRATION} crumbs={['User Management']}>
                  <UsersPage />
                </AppShell>
              }
            />
            <Route path="/users/:id" element={<UserRoute />} />
            <Route
              path="/teams"
              element={
                <AppShell root={ADMINISTRATION} crumbs={['Support Teams']}>
                  <TeamsPage />
                </AppShell>
              }
            />
            <Route path="/teams/:id" element={<TeamRoute />} />
            <Route path="/categories/:id?" element={<CategoriesRoute />} />
            <Route
              path="/audit-logs"
              element={
                <AppShell root={ADMINISTRATION} crumbs={['Audit Logs']}>
                  <AuditLogsPage />
                </AppShell>
              }
            />
          </Route>

          <Route path="*" element={<StatusScreen status="notFound" />} />
        </Route>
      </Route>
    </Routes>
  )
}

/** Starts each page at the top; opening a dialog keeps the position. */
function ScrollToTop() {
  const page = useLocation().pathname.split('/', 3).join('/')
  useEffect(() => {
    // Braces matter: some browsers return a promise, which isn't a cleanup.
    window.scrollTo(0, 0)
  }, [page])
  return <Outlet />
}

interface LoadedProps<T> {
  query: Loadable & { data: T | undefined; isFetching: boolean }
  children: (data: T) => ReactNode
}

/** Shows the page once its data is there, or why it can't be shown. */
function Loaded<T>({ query, children }: LoadedProps<T>) {
  const { data, error, isFetching, refetch } = query
  if (data !== undefined) return children(data)
  if (isFetching)
    return (
      <AppShell crumbs={['Loading Workspace']}>
        <LoadingPage />
      </AppShell>
    )
  const status = error instanceof ApiError ? error.status : 0
  if (status === 403) return <StatusScreen status="forbidden" />
  // 400 means that the id in the URL is not a number.
  if (status === 404 || status === 400)
    return <StatusScreen status="notFound" />
  return <StatusScreen status="offline" onAction={() => refetch()} />
}

function TicketRoute() {
  const { id = '', action } = useParams()
  const { role } = useAuth()
  return (
    <Loaded query={useTicketDetails(id)}>
      {(ticket) => (
        <AppShell
          crumbs={[
            role === 'SUPERVISOR' ? 'Team Tickets' : 'Tickets',
            ticket.ticketNumber,
          ]}
        >
          <TicketDetailPage key={id} ticket={ticket} action={action} />
        </AppShell>
      )}
    </Loaded>
  )
}

function ApprovalRoute() {
  const { id = '', action } = useParams()
  return (
    <Loaded query={useTicketDetails(id)}>
      {({ approval, ...ticket }) =>
        approval ? (
          <AppShell crumbs={['Approval Requests', ticket.ticketNumber]}>
            <ApprovalDetailPage
              key={id}
              ticket={{ ...ticket, approval }}
              action={action}
            />
          </AppShell>
        ) : (
          <StatusScreen status="notFound" />
        )
      }
    </Loaded>
  )
}

function ReportsRoute() {
  const { step } = useParams()
  const [params] = useSearchParams()
  const report = params.get('type') === 'approval' ? 'approval' : 'ticket'
  if (step && step !== 'export') return <StatusScreen status="notFound" />
  return (
    <AppShell
      crumbs={[
        'Reports',
        report === 'ticket' ? 'Ticket Report' : 'Approval Report',
      ]}
    >
      <ReportsPage key={report} report={report} exported={Boolean(step)} />
    </AppShell>
  )
}

function UserRoute() {
  const { id } = useParams()
  return (
    <Loaded query={useUsers()}>
      {(users) => {
        const account = users.find((user) => String(user.id) === id)
        if (!account) return <StatusScreen status="notFound" />
        return (
          <AppShell
            root={ADMINISTRATION}
            crumbs={['User Management', account.fullName]}
          >
            <UserDetailPage key={id} account={account} />
          </AppShell>
        )
      }}
    </Loaded>
  )
}

function TeamRoute() {
  const { id } = useParams()
  return (
    <Loaded query={useTeams()}>
      {(teams) => {
        const team = teams.find((item) => String(item.id) === id)
        if (!team) return <StatusScreen status="notFound" />
        return (
          <AppShell root={ADMINISTRATION} crumbs={['Support Teams', team.name]}>
            <TeamDetailPage key={id} team={team} />
          </AppShell>
        )
      }}
    </Loaded>
  )
}

function CategoriesRoute() {
  const { id } = useParams()
  return (
    <Loaded query={useCategories()}>
      {(categories) => {
        const category = categories.find((item) => String(item.id) === id)
        if (id && id !== 'new' && !category)
          return <StatusScreen status="notFound" />
        return (
          <AppShell root={ADMINISTRATION} crumbs={['Categories']}>
            <CategoriesPage
              categories={categories}
              editing={id === 'new' ? 'new' : category}
            />
          </AppShell>
        )
      }}
    </Loaded>
  )
}

export default App
