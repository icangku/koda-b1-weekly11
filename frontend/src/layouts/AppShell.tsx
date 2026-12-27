import { Headset, LayoutDashboard, Menu } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { useUser } from '../auth/authContext'
import { useIsMobile } from '../lib/hooks'
import { ROLE_LABEL } from '../lib/labels'
import type { Role } from '../types'
import { AccountMenu } from '../components/AccountMenu'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { Navigation } from '../components/Navigation'
import { NotificationBell } from '../components/NotificationBell'

// The design draws each workspace's frame slightly differently.
const compact = {
  sidebar: 'pt-[22px] pb-5',
  brand: 'gap-[26px]',
  tile: 'size-8 rounded-lg',
  wordmark: 'text-[21px]/[30px]',
  main: 'gap-6 p-8',
}
const FRAME: Record<Role, typeof compact> = {
  REQUESTER: compact,
  AGENT: compact,
  SUPERVISOR: {
    sidebar: 'pt-6 pb-[22px]',
    brand: 'gap-8',
    tile: 'size-[34px] rounded-[9px]',
    wordmark: 'text-xl/7',
    main: 'gap-6 px-8 pt-7 pb-8',
  },
  ADMIN: {
    sidebar: 'pt-6 pb-5',
    brand: 'gap-[33px]',
    tile: 'size-8 rounded-lg',
    wordmark: 'text-xl/7',
    main: 'gap-[22px] px-8 pt-7 pb-8',
  },
}

interface Props {
  root?: string
  /** Page names after the root, outermost first. */
  crumbs: string[]
  children: ReactNode
}

export function AppShell(props: Props) {
  return useIsMobile() ? (
    <MobileShell {...props} />
  ) : (
    <DesktopShell {...props} />
  )
}

function DesktopShell({ root = 'Workspace', crumbs, children }: Props) {
  const { pathname } = useLocation()
  const { role } = useUser()
  const frame = FRAME[role]
  const supervisor = role === 'SUPERVISOR'
  const admin = role === 'ADMIN'
  // The supervisor design separates each level; the others use one label.
  const levels = supervisor ? crumbs : [crumbs.join(' / ')]

  return (
    <div className="flex min-h-screen">
      <aside
        className={`sticky top-0 flex h-screen w-[248px] shrink-0 flex-col justify-between gap-6 bg-nav px-5 ${frame.sidebar}`}
      >
        <div className={`flex min-h-0 flex-col overflow-y-auto ${frame.brand}`}>
          <div className="flex items-center gap-2.5">
            <span
              className={`flex items-center justify-center bg-primary text-surface ${frame.tile}`}
            >
              <Icon as={Headset} size={20} />
            </span>
            <span className={`font-bold text-surface ${frame.wordmark}`}>
              KodaDesk
            </span>
          </div>
          <Navigation role={role} path={pathname} />
        </div>
        <AccountMenu placement="sidebar" />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={`flex h-16 shrink-0 items-center gap-3 bg-surface px-8 ${supervisor || admin ? 'border-b border-line' : ''}`}
        >
          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 flex-1 items-center gap-2.5 text-[13px]/[19px] text-muted"
          >
            {!supervisor && !admin && (
              <Icon as={LayoutDashboard} size={20} className="-m-px text-nav-icon" />
            )}
            <a href="#/" className="hover:text-ink">
              {root}
            </a>
            {levels.map((level, index) => (
              <span key={level} className="contents">
                <span aria-hidden="true">{supervisor ? '›' : '/'}</span>
                <span
                  aria-current={index === levels.length - 1 ? 'page' : undefined}
                  className="truncate font-semibold text-ink"
                >
                  {level}
                </span>
              </span>
            ))}
          </nav>
          <div className={`flex items-center ${supervisor ? 'gap-[5px]' : 'gap-4'}`}>
            <NotificationBell />
            <AccountMenu placement="header" />
          </div>
        </header>
        <main className={`flex flex-col ${frame.main}`}>{children}</main>
      </div>
    </div>
  )
}

function MobileShell({ children }: Props) {
  const { pathname } = useLocation()
  const { role } = useUser()
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  return (
    <div className="min-h-screen">
      <header className="flex h-16 items-center gap-2 bg-nav px-4">
        <button
          type="button"
          aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
          className="p-3 text-surface focus-visible:outline-surface"
        >
          <Icon as={Menu} size={20} />
        </button>
        <a href="#/" className="flex items-center gap-2" onClick={closeMenu}>
          <span className="flex h-[35px] w-6 items-center justify-center rounded-lg bg-primary text-surface">
            <Icon as={Headset} size={20} />
          </span>
          <span className="text-[17px]/[23px] font-bold text-surface">
            KodaDesk
          </span>
        </a>
        <div className="flex flex-1 items-center justify-end gap-[3px]">
          <NotificationBell mobile />
          <AccountMenu placement="header" />
        </div>
      </header>
      {menuOpen && (
        <div className="flex flex-col gap-4 p-4">
          <nav
            aria-label="Main"
            className="rounded-xl border border-line bg-nav p-4"
          >
            <p className="pb-3 text-[11px]/[15px] font-semibold text-nav-text uppercase">
              {role === 'ADMIN' ? 'Administrator' : ROLE_LABEL[role]} workspace
            </p>
            <Navigation role={role} path={pathname} mobile onNavigate={closeMenu} />
          </nav>
          <Button variant="secondary" onClick={closeMenu}>
            Close Navigation
          </Button>
        </div>
      )}
      {/* Kept mounted so an unsent draft survives opening the menu. */}
      <main hidden={menuOpen}>
        <div className="flex flex-col gap-4 p-4">{children}</div>
      </main>
    </div>
  )
}
