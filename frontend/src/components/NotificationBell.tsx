import { Bell } from 'lucide-react'
import { useUser } from '../auth/authContext'
import { useNotifications, useUnreadCount } from '../hooks/queries'
import { useNotificationActions } from '../hooks/useNotificationActions'
import { formatDateTime } from '../lib/format'
import { Button, ButtonLink } from './Button'
import { Icon } from './Icon'
import { LoadState } from './LoadState'
import { Popover } from './Popover'

export function NotificationBell({ mobile = false }: { mobile?: boolean }) {
  const { role } = useUser()
  const unread = useUnreadCount()
  const boxed = role === 'ADMIN' && !mobile
  const soft = role === 'SUPERVISOR' && !mobile
  const label = unread ? `Notifications, ${unread} unread` : 'Notifications'

  const content = (
    <>
      <Icon as={Bell} size={mobile ? 20 : 16} />
      {unread > 0 && (
        <span
          className={`flex items-center justify-center text-[11px]/4 font-semibold ${
            soft
              ? 'h-[26px] w-6 rounded-md bg-primary-soft text-primary'
              : 'min-w-[17px] rounded-full bg-primary px-[5px] text-surface'
          } ${mobile ? 'py-px' : ''}`}
        >
          {unread}
        </span>
      )}
    </>
  )

  if (mobile) {
    return (
      <a
        href="#/notifications"
        aria-label={label}
        className="flex items-center gap-1 p-2 text-surface"
      >
        {content}
      </a>
    )
  }

  return (
    <Popover
      label={label}
      trigger={content}
      triggerClassName={
        boxed
          ? 'flex h-[38px] min-w-[38px] items-center justify-center gap-1.5 rounded-lg border border-line px-2 text-primary'
          : `flex items-center gap-[7px] p-[7px] ${role === 'REQUESTER' ? 'text-muted' : 'text-primary'}`
      }
      panelClassName="top-full right-0 flex w-[390px] flex-col gap-3 rounded-[14px] p-[18px] shadow-lg"
    >
      {(close) => <Panel unread={unread} close={close} />}
    </Popover>
  )
}

/** Loads the newest notifications each time it opens. */
function Panel({ unread, close }: { unread: number; close: () => void }) {
  const list = useNotifications({ size: 3 })
  const { hrefFor, read, readAll } = useNotificationActions()
  const items = list.data?.items ?? []
  return (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-lg/[26px] font-semibold">Notifications</h2>
            <Button variant="ghost" onClick={close}>
              Close
            </Button>
          </div>
          <LoadState query={list} />
          {list.data?.items.length === 0 && (
            <p className="text-[13px]/[19px] text-secondary">
              You’re all caught up. New notifications will appear here.
            </p>
          )}
          {items.map((item) => (
            <a
              key={item.id}
              href={hrefFor(item)}
              onClick={() => {
                read(item)
                close()
              }}
              className={`flex flex-col gap-1 rounded-[10px] border border-line p-2.5 ${item.isRead ? 'hover:bg-subtle' : 'bg-primary-soft'}`}
            >
              <span className="text-[13px]/[19px] font-semibold">
                {item.title}
                {!item.isRead && <span className="sr-only"> (unread)</span>}
              </span>
              <span className="text-[13px]/[19px] text-secondary">
                {item.message}
              </span>
              <time
                dateTime={item.createdAt}
                className="text-[11px]/4 text-secondary"
              >
                {formatDateTime(item.createdAt)}
              </time>
            </a>
          ))}
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              disabled={unread === 0}
              onClick={() => readAll()}
            >
              Mark All as Read
            </Button>
            <ButtonLink href="#/notifications" onClick={close}>
              View All Notifications
            </ButtonLink>
          </div>
        </>
  )
}
