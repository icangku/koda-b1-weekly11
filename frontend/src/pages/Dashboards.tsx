import {
  ArrowRight,
  CircleCheck,
  CirclePlay,
  ClipboardCheck,
  History,
  Inbox,
  Layers,
  Network,
  Plus,
  Ticket as TicketIcon,
  Users,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useUser } from '../auth/authContext'
import { ApprovalBadge } from '../components/Badge'
import { ButtonLink } from '../components/Button'
import { Card } from '../components/Card'
import { Icon } from '../components/Icon'
import { LoadState } from '../components/LoadState'
import { Metrics } from '../components/Metrics'
import { PageHeader, SectionHeader } from '../components/PageHeader'
import { TicketTable } from '../components/TicketTable'
import {
  useApprovals,
  useAuditLogs,
  useCategories,
  useSupervisedTeams,
  useTeams,
  useTicketCount,
  useTickets,
  useUsers,
} from '../hooks/queries'
import { useTicketList } from '../hooks/useTicketList'
import { formatDateTime, greeting, plural } from '../lib/format'
import { useIsMobile } from '../lib/hooks'
import { AuditTable } from '../components/AuditTable'
import { TeamTicketTable } from '../components/TeamTicketTable'

export function DashboardPage() {
  const { role } = useUser()
  switch (role) {
    case 'REQUESTER':
      return <RequesterDashboard />
    case 'AGENT':
      return <AgentDashboard />
    case 'SUPERVISOR':
      return <SupervisorDashboard />
    case 'ADMIN':
      return <AdminDashboard />
  }
}

function RequesterDashboard() {
  const isMobile = useIsMobile()
  const { user } = useUser()
  const list = useTicketList()
  const total = useTicketCount({})
  const open = useTicketCount({ status: 'OPEN' })
  const inProgress = useTicketCount({ status: 'IN_PROGRESS' })
  const awaiting = useTicketCount({ status: 'OPEN', approvalStatus: 'PENDING' })
  const resolved = useTickets({ status: 'RESOLVED', size: 1 }).data
  const toReview = resolved?.items[0]

  const metrics = (
    <Metrics
      items={[
        {
          label: 'Total My Tickets',
          value: total,
          icon: TicketIcon,
          href: '#/tickets',
        },
        {
          label: 'Open',
          value: open,
          icon: Inbox,
          href: '#/tickets?status=OPEN',
        },
        {
          label: 'In Progress',
          value: inProgress,
          icon: CirclePlay,
          href: '#/tickets?status=IN_PROGRESS',
        },
        isMobile
          ? {
              label: 'Resolved',
              value: resolved?.totalItems,
              icon: CircleCheck,
              href: '#/tickets?status=RESOLVED',
            }
          : {
              label: 'Awaiting Approval',
              value: awaiting,
              icon: ClipboardCheck,
              href: '#/tickets?status=OPEN&approval=PENDING',
              warning: true,
            },
      ]}
    />
  )

  if (isMobile) {
    return (
      <MobileDashboard
        subtitle={`Welcome, ${user.fullName}. Here’s your ticket overview.`}
        workspace="Requester workspace"
        metrics={metrics}
        title="My tickets"
        text="Track requests and create a new ticket."
        primary={['Create Ticket', '#/tickets/new']}
        secondary={['View My Tickets', '#/tickets']}
      />
    )
  }

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user.fullName}.`}
        subtitle="Track your requests and see what needs your attention."
        action={
          <ButtonLink href="#/tickets/new">
            <Icon as={Plus} />
            Create Ticket
          </ButtonLink>
        }
      />
      {metrics}
      <TicketTable
        title="Recent My Tickets"
        subtitle="Updates on tickets you submitted."
        {...list}
        action={
          <ButtonLink href="#/tickets" variant="ghost">
            View all
          </ButtonLink>
        }
      />
      <div className="grid grid-cols-2 gap-4">
        {toReview && (
          <InfoCard
            title="Resolution to review"
            text={`${toReview.ticketNumber} has been resolved. Confirm or reopen the request after checking it.`}
            link={`Review ${toReview.ticketNumber} →`}
            href={`#/tickets/${toReview.id}`}
          />
        )}
        <InfoCard
          title="Need a hand?"
          text="Start a request for hardware, access or other internal support."
          link="Create a ticket →"
          href="#/tickets/new"
        />
      </div>
    </>
  )
}

function AgentDashboard() {
  const isMobile = useIsMobile()
  const { user } = useUser()
  const list = useTicketList()
  const total = useTicketCount({})
  const open = useTicketCount({ status: 'OPEN' })
  const inProgress = useTicketCount({ status: 'IN_PROGRESS' })
  const onHold = useTicketCount({ status: 'PENDING' })
  const resolved = useTicketCount({ status: 'RESOLVED' })

  const metrics = (
    <Metrics
      items={[
        {
          label: isMobile ? 'Assigned Tickets' : 'My Assigned Tickets',
          value: total,
          icon: TicketIcon,
          href: '#/tickets',
        },
        {
          label: 'Open',
          value: open,
          icon: isMobile ? Inbox : TicketIcon,
          href: '#/tickets?status=OPEN',
        },
        {
          label: 'In Progress',
          value: inProgress,
          icon: CirclePlay,
          href: '#/tickets?status=IN_PROGRESS',
        },
        {
          label: 'Resolved',
          value: resolved,
          icon: CircleCheck,
          href: '#/tickets?status=RESOLVED',
        },
      ]}
    />
  )

  if (isMobile) {
    return (
      <MobileDashboard
        subtitle={`Welcome, ${user.fullName}. Here’s your assigned work.`}
        workspace="Agent workspace"
        metrics={metrics}
        title="Assigned work"
        text={
          total !== 0
            ? `Review the ${plural(total ?? 2, 'ticket')} assigned to you.`
            : 'No tickets are assigned to you yet.'
        }
        primary={['My Assigned Tickets', '#/tickets']}
      />
    )
  }

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user.fullName}.`}
        subtitle="See what’s assigned to you and pick up where you left off."
        action={<ButtonLink href="#/tickets">View Assigned Tickets</ButtonLink>}
      />
      {metrics}
      <TicketTable
        title="Assigned ticket queue"
        subtitle="Only tickets assigned to your account."
        {...list}
        action={
          <ButtonLink href="#/tickets" variant="ghost">
            View all
          </ButtonLink>
        }
      />
      <div className="grid grid-cols-2 gap-4">
        <InfoCard
          title="On hold"
          text={
            onHold
              ? `${onHold} ${plural(onHold, 'ticket is', 'tickets are')} waiting for information. Continue working once you have it.`
              : 'None of your tickets are waiting for information.'
          }
          link="View tickets on hold →"
          href="#/tickets?status=PENDING"
        />
        <InfoCard
          title="Your scope"
          text="You only see tickets assigned to you. Internal notes are never shared with the requester."
          link="View assigned queue →"
          href="#/tickets"
        />
      </div>
    </>
  )
}

function SupervisorDashboard() {
  const isMobile = useIsMobile()
  const { user } = useUser()
  const list = useTicketList()
  const approvals = useApprovals({ status: 'PENDING', size: 3 })
  const pending = approvals.data?.totalItems
  const open = useTicketCount({ status: 'OPEN' })
  const inProgress = useTicketCount({ status: 'IN_PROGRESS' })
  const unassigned = useTicketCount({ status: 'OPEN', unassigned: true })
  const teams =
    useSupervisedTeams()
      .map((team) => team.name)
      .join(', ') || 'your team'

  const metrics = (
    <Metrics
      items={[
        {
          label: 'Team Open Tickets',
          value: open,
          icon: isMobile ? Inbox : TicketIcon,
          href: '#/tickets?status=OPEN',
        },
        {
          label: 'Unassigned',
          value: unassigned,
          icon: isMobile ? Users : Inbox,
          href: '#/tickets?status=UNASSIGNED',
        },
        {
          label: 'Pending Approvals',
          value: pending,
          icon: ClipboardCheck,
          href: '#/approvals',
          warning: true,
        },
        {
          label: 'In Progress',
          value: inProgress,
          icon: CirclePlay,
          href: '#/tickets?status=IN_PROGRESS',
        },
      ]}
    />
  )

  if (isMobile) {
    return (
      <MobileDashboard
        subtitle={`Welcome, ${user.fullName}. Here’s your team overview.`}
        workspace="Supervisor workspace"
        metrics={metrics}
        title="Team actions"
        text={
          pending === undefined
            ? 'Review the requests of your team.'
            : pending === 0
              ? 'No requests are awaiting an approval decision.'
            : pending === 1
              ? 'One request is awaiting an approval decision.'
              : `${pending} requests are awaiting an approval decision.`
        }
        primary={['Approval Requests', '#/approvals']}
        secondary={['Reports', '#/reports']}
      />
    )
  }

  return (
    <>
      <PageHeader
        eyebrow="Supervisor workspace"
        title="Dashboard"
        subtitle={`Monitor tickets, assign work, and review requests for ${teams}.`}
        action={
          <ButtonLink variant="secondary" href="#/tickets">
            View Team Tickets
          </ButtonLink>
        }
      />
      {metrics}
      <SectionHeader
        title="Approval Queue"
        subtitle="Requests that need a decision in your team."
        action={<TextLink href="#/approvals">View all approvals →</TextLink>}
      />
      <LoadState query={approvals} />
      {pending === 0 && (
        <Card className="px-5 py-4 text-[13px]/[19px] text-secondary">
          No requests are waiting for a decision.
        </Card>
      )}
      {approvals.data?.items.map((request) => (
        <Card
          key={request.id}
          className="flex items-center gap-4 px-5 py-3.5"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-xs/[17px] font-semibold text-primary">
              {request.ticketNumber}
            </p>
            <h3 className="truncate text-[15px]/[22px] font-semibold">
              {request.ticketTitle}
            </h3>
            <p className="text-xs/[17px] text-secondary">
              {request.requestedByName} · {request.categoryName} ·{' '}
              {formatDateTime(request.requestedAt)}
            </p>
          </div>
          <ApprovalBadge value={request.status} />
          <ButtonLink href={`#/approvals/${request.ticketId}`}>
            Review Approval
          </ButtonLink>
        </Card>
      ))}
      <SectionHeader
        title="Team Ticket Queue"
        subtitle="Recent tickets in your support team."
        action={<TextLink href="#/tickets">View all team tickets →</TextLink>}
      />
      <TeamTicketTable {...list} />
    </>
  )
}

function AdminDashboard() {
  const isMobile = useIsMobile()
  const { user } = useUser()
  const users = useUsers().data
  const teams = useTeams().data?.filter((team) => team.isActive)
  const categories = useCategories().data?.filter((item) => item.isActive)
  const audit = useAuditLogs({ size: 4 })

  const items = [
    {
      label: 'Total Users',
      value: users?.length,
      icon: Users,
      href: '#/users',
    },
    {
      label: isMobile ? 'Active Teams' : 'Active Support Teams',
      value: teams?.length,
      icon: Network,
      href: '#/teams',
    },
    {
      label: 'Active Categories',
      value: categories?.length,
      icon: Layers,
      href: '#/categories',
    },
  ]

  if (isMobile) {
    return (
      <MobileDashboard
        subtitle={`Welcome, ${user.fullName}. Here’s your system overview.`}
        workspace="Administrator workspace"
        metrics={<Metrics items={items} />}
        title="Administration"
        text="Manage routing and review system activity."
        primary={['Categories', '#/categories']}
        secondary={['Reports', '#/reports']}
      />
    )
  }

  const shortcuts = [
    {
      title: 'Manage Users',
      text: 'Accounts and roles',
      icon: Users,
      href: '#/users',
    },
    {
      title: 'Manage Teams',
      text: 'Team access and members',
      icon: Network,
      href: '#/teams',
    },
    {
      title: 'Manage Categories',
      text: 'Routing and approvals',
      icon: Layers,
      href: '#/categories',
    },
  ]

  return (
    <>
      <PageHeader
        eyebrow="Administrator workspace"
        title="System Overview"
        subtitle="Monitor daily activity and manage KodaDesk administration."
      />
      <Metrics
        items={[
          ...items,
          {
            label: 'Audit Events',
            value: audit.data?.totalItems,
            icon: History,
            href: '#/audit-logs',
          },
        ]}
      />
      <Card className="flex flex-col gap-3 p-[18px]">
        <SectionHeader
          title="Administration shortcuts"
          subtitle="Manage common resources and access."
        />
        <ul className="grid grid-cols-3 gap-3">
          {shortcuts.map(({ title, text, icon, href }) => (
            <li key={href}>
              <a
                href={href}
                className="flex h-full items-center gap-3 rounded-lg bg-field px-3.5 py-3 text-primary hover:bg-primary-soft"
              >
                <Icon as={icon} size={24} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm/5 font-semibold text-ink">
                    {title}
                  </span>
                  <span className="text-xs/[17px] text-secondary">{text}</span>
                </span>
                <Icon as={ArrowRight} />
              </a>
            </li>
          ))}
        </ul>
      </Card>
      <SectionHeader
        title="Recent audit activity"
        subtitle="System events from the current authorized scope."
        action={
          <ButtonLink variant="secondary" href="#/audit-logs">
            View Audit Logs
          </ButtonLink>
        }
      />
      <AuditTable events={audit.data?.items} query={audit} />
    </>
  )
}

interface MobileDashboardProps {
  subtitle: string
  workspace: string
  metrics: ReactNode
  title: string
  text: string
  primary: [label: string, href: string]
  secondary?: [label: string, href: string]
}

function MobileDashboard(props: MobileDashboardProps) {
  return (
    <>
      <PageHeader title="Dashboard" subtitle={props.subtitle} />
      <p className="text-[11px]/[15px] font-semibold text-primary uppercase">
        {props.workspace}
      </p>
      {props.metrics}
      <Card className="flex flex-col gap-3 p-4">
        <h2 className="text-[15px]/[21px] font-semibold">{props.title}</h2>
        <p className="text-[13px]/[18px] text-secondary">{props.text}</p>
        <ButtonLink href={props.primary[1]}>{props.primary[0]}</ButtonLink>
        {props.secondary && (
          <ButtonLink variant="secondary" href={props.secondary[1]}>
            {props.secondary[0]}
          </ButtonLink>
        )}
      </Card>
    </>
  )
}

function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className="text-[13px]/[19px] font-semibold text-primary hover:underline"
    >
      {children}
    </a>
  )
}

interface InfoCardProps {
  title: string
  text: string
  link: string
  href: string
}

function InfoCard({ title, text, link, href }: InfoCardProps) {
  return (
    <Card className="flex flex-col items-start gap-2 p-4">
      <h2 className="text-base/[23px] font-semibold">{title}</h2>
      <p className="text-[13px]/[19px] text-muted">{text}</p>
      <a
        href={href}
        className="text-[13px]/[19px] font-semibold text-primary hover:underline"
      >
        {link}
      </a>
    </Card>
  )
}
