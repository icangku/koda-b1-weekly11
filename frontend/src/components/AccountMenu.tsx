import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { useAuth, useUser } from '../auth/authContext'
import { useAction } from '../hooks/useAction'
import { useGo } from '../hooks/useGo'
import { ROLE_LABEL } from '../lib/labels'
import { Avatar } from './Avatar'
import { Icon } from './Icon'
import { Popover } from './Popover'

interface Props {
  placement: 'sidebar' | 'header'
}

/** Profile, workspace switch and sign-out for the signed-in account. */
export function AccountMenu({ placement }: Props) {
  const { user, role } = useUser()
  const { signOut, switchRole } = useAuth()
  const { go } = useGo()
  const { run, pending, error } = useAction()
  const roleName = role === 'ADMIN' ? 'Administrator' : ROLE_LABEL[role]
  const item =
    'rounded-lg px-3 py-2.5 text-left text-[13px]/5 font-medium hover:bg-primary-soft'

  let trigger: ReactNode
  let triggerClassName: string
  if (placement === 'sidebar') {
    const card = role === 'REQUESTER' || role === 'AGENT'
    triggerClassName = `flex w-full items-center gap-2.5 text-left focus-visible:outline-surface ${
      card
        ? 'rounded-[10px] bg-nav-account p-2.5'
        : `border-t ${role === 'ADMIN' ? 'border-nav-line pt-3.5' : 'border-line pt-[18px]'}`
    }`
    trigger = (
      <>
        <Avatar name={user.fullName} />
        <span className="flex min-w-0 flex-1 flex-col gap-px">
          <span className="truncate text-sm/5 font-semibold text-surface">
            {user.fullName}
          </span>
          <span className="text-xs/[17px] text-nav-text">{roleName}</span>
        </span>
        {role !== 'SUPERVISOR' && (
          <Icon as={ChevronDown} className="text-nav-text" />
        )}
      </>
    )
  } else {
    triggerClassName = 'flex items-center gap-4 rounded-full'
    trigger = (
      <>
        <Avatar name={user.fullName} />
        {role === 'ADMIN' && (
          <Icon as={ChevronDown} className="text-muted max-lg:hidden" />
        )}
      </>
    )
  }

  return (
    <Popover
      label={`Account menu for ${user.fullName}, ${roleName}`}
      trigger={trigger}
      triggerClassName={triggerClassName}
      panelClassName={`flex w-[208px] flex-col rounded-xl p-1.5 shadow-lg ${
        placement === 'sidebar' ? 'bottom-full left-0 mb-2' : 'top-full right-0 mt-2'
      }`}
    >
      {(close) => (
        <>
          <a href="#/profile" onClick={close} className={item}>
            My Profile
          </a>
          {user.roles
            .filter((other) => other !== role)
            .map((other) => (
              <button
                key={other}
                type="button"
                className={item}
                onClick={() => {
                  close()
                  switchRole(other)
                  go('/')
                }}
              >
                Switch to {ROLE_LABEL[other]}
              </button>
            ))}
          <button
            type="button"
            className={item}
            disabled={pending}
            onClick={() => void run(signOut)}
          >
            Logout
          </button>
          {error && (
            <p role="alert" className="px-3 pb-2 text-xs/[17px] text-danger">
              {error}
            </p>
          )}
        </>
      )}
    </Popover>
  )
}
