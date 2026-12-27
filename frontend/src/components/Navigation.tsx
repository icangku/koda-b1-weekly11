import {
  Bell,
  ChartNoAxesColumn,
  ClipboardCheck,
  History,
  Layers,
  LayoutDashboard,
  Network,
  Plus,
  Ticket,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '../types'
import { Icon } from './Icon'

interface Item {
  label: string
  path: string
  icon: LucideIcon
  /** The mobile menu in the design only lists the pages made for mobile. */
  desktopOnly?: boolean
}

interface Section {
  title: string
  items: Item[]
}

const dashboard: Item = { label: 'Dashboard', path: '/', icon: LayoutDashboard }
const reports: Item = {
  label: 'Reports',
  path: '/reports',
  icon: ChartNoAxesColumn,
}
const account: Item[] = [
  { label: 'Notifications', path: '/notifications', icon: Bell },
  { label: 'My Profile', path: '/profile', icon: UserRound, desktopOnly: true },
]

const SECTIONS: Record<Role, Section[]> = {
  REQUESTER: [
    {
      title: 'Workspace',
      items: [
        dashboard,
        { label: 'My Tickets', path: '/tickets', icon: Ticket },
        { label: 'Create Ticket', path: '/tickets/new', icon: Plus },
        ...account,
      ],
    },
  ],
  AGENT: [
    {
      title: 'Workspace',
      items: [
        dashboard,
        { label: 'My Assigned Tickets', path: '/tickets', icon: Ticket },
        ...account,
      ],
    },
  ],
  SUPERVISOR: [
    {
      title: 'Workspace',
      items: [
        dashboard,
        {
          label: 'Team Tickets',
          path: '/tickets',
          icon: Ticket,
          desktopOnly: true,
        },
        {
          label: 'Approval Requests',
          path: '/approvals',
          icon: ClipboardCheck,
        },
        reports,
      ],
    },
    { title: 'Account', items: account },
  ],
  ADMIN: [
    { title: 'Workspace', items: [dashboard] },
    {
      title: 'Administration',
      items: [
        {
          label: 'User Management',
          path: '/users',
          icon: Users,
          desktopOnly: true,
        },
        {
          label: 'Support Teams',
          path: '/teams',
          icon: Network,
          desktopOnly: true,
        },
        { label: 'Categories', path: '/categories', icon: Layers },
        {
          label: 'Audit Logs',
          path: '/audit-logs',
          icon: History,
          desktopOnly: true,
        },
        reports,
      ],
    },
    { title: 'Account', items: account },
  ],
}

// Section spacing differs between the workspaces in the design.
const DESKTOP: Record<Role, { nav: string; title: string; list: string }> = {
  REQUESTER: {
    nav: '',
    title: 'px-3 pb-[9px] text-[11px]/4 text-nav-text',
    list: 'gap-[5px]',
  },
  AGENT: {
    nav: '',
    title: 'px-3 pb-[9px] text-[11px]/4 text-nav-text',
    list: 'gap-[5px]',
  },
  SUPERVISOR: {
    nav: 'gap-[5px]',
    title: 'pb-[5px] text-[11px]/4 tracking-[1.1px] text-nav-text',
    list: 'gap-[5px]',
  },
  ADMIN: {
    nav: 'gap-[26px]',
    title: 'pb-1 text-[10px]/[15px] text-nav-label',
    list: 'gap-1',
  },
}

interface Props {
  role: Role
  path: string
  mobile?: boolean
  onNavigate?: () => void
}

export function Navigation({ role, path, mobile = false, onNavigate }: Props) {
  const sections = SECTIONS[role]
  // The longest matching path wins, so "Create Ticket" beats "My Tickets".
  const current = sections
    .flatMap((section) => section.items)
    .filter((item) => path === item.path || path.startsWith(`${item.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0]

  const renderItem = ({ label, path: to, icon }: Item) => {
    const isCurrent = current?.path === to
    // The mobile menu in the design does not mark the current page visually.
    const active = isCurrent && !mobile
    return (
      <li key={to}>
        <a
          href={`#${to}`}
          aria-current={isCurrent ? 'page' : undefined}
          onClick={onNavigate}
          className={`flex min-h-[45px] w-[208px] items-center gap-3 rounded-lg px-3 py-[11px] text-sm/5 font-medium ${
            active
              ? 'bg-nav-active text-surface'
              : 'text-nav-text hover:bg-nav-active/50'
          }`}
        >
          <Icon as={icon} size={20} className={active ? '' : 'text-nav-icon'} />
          {label}
        </a>
      </li>
    )
  }

  if (mobile) {
    return (
      <ul className="flex flex-col gap-3">
        {sections
          .flatMap((section) => section.items)
          .filter((item) => !item.desktopOnly)
          .map(renderItem)}
      </ul>
    )
  }

  const style = DESKTOP[role]
  return (
    <nav aria-label="Main" className={`flex flex-col ${style.nav}`}>
      {sections.map((section) => (
        <div key={section.title}>
          <p className={`font-semibold uppercase ${style.title}`}>
            {section.title}
          </p>
          <ul className={`flex flex-col ${style.list}`}>
            {section.items.map(renderItem)}
          </ul>
        </div>
      ))}
    </nav>
  )
}
