import { Bell } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { useUser } from '../auth/authContext'
import { Button, ButtonLink } from '../components/Button'
import { Banner, Callout } from '../components/Banner'
import { Card } from '../components/Card'
import { Pager } from '../components/DataTable'
import { Icon } from '../components/Icon'
import { LoadState } from '../components/LoadState'
import { PageHeader } from '../components/PageHeader'
import { useNotifications, useUnreadCount } from '../hooks/queries'
import { useNotificationActions } from '../hooks/useNotificationActions'
import { usePaging } from '../hooks/usePaging'
import { formatDateTime } from '../lib/format'
import { useIsMobile } from '../lib/hooks'

export function NotificationsPage() {
  const isMobile = useIsMobile()
  const { role } = useUser()
  const unreadOnly = useSearchParams()[0].get('show') === 'unread'
  const unread = useUnreadCount()
  const { page, size, paging: pagingFor } = usePaging({ unreadOnly })
  const list = useNotifications({
    unreadOnly: unreadOnly || undefined,
    page,
    size,
  })
  const { hrefFor, read, readAll, pending, error } = useNotificationActions()
  const items = list.data?.items
  const total = list.data?.totalItems ?? 0
  const paging = pagingFor(total)
  // Reading the last item of the last unread page leaves that page empty.
  if (items?.length === 0 && total > 0 && page > 1)
    paging.onPage(list.data?.totalPages ?? 1)

  const messages = (
    <>
      {error && <Banner tone="danger">{error}</Banner>}
      <LoadState query={list} />
    </>
  )
  const markAll = (
    <Button
      variant="secondary"
      disabled={unread === 0 || pending}
      onClick={readAll}
    >
      Mark All as Read
    </Button>
  )
  const tabs = [
    { label: 'All', href: '#/notifications', current: !unreadOnly },
    {
      label: unread ? `Unread (${unread})` : 'Unread',
      href: '#/notifications?show=unread',
      current: unreadOnly,
    },
  ]

  if (isMobile) {
    if (items?.length === 0 && !unreadOnly) {
      return (
        <>
          <PageHeader
            title="Notifications"
            subtitle="Updates on your tickets and approvals."
          />
          <Card className="flex flex-col gap-2 p-4">
            <p className="text-[11px]/[15px] font-semibold text-primary">
              ALL CAUGHT UP
            </p>
            <h2 className="text-[17px]/6 font-semibold">No new notifications</h2>
            <p className="text-[13px]/[18px] text-secondary">
              New updates will appear here.
            </p>
          </Card>
        </>
      )
    }
    if (items?.length === 0) {
      return (
        <>
          <PageHeader title="Notifications" subtitle="Unread updates." />
          <Callout tone="info" title="No unread notifications">
            You’re all caught up.
          </Callout>
          <ButtonLink variant="secondary" href="#/notifications">
            View All Notifications
          </ButtonLink>
        </>
      )
    }
    return (
      <>
        <PageHeader
          title="Notifications"
          subtitle="Updates on your tickets and approvals."
        />
        {/* The supervisor design has neither: its one item links to the review. */}
        {role !== 'SUPERVISOR' || total > 1 || unreadOnly ? (
          <>
            {markAll}
            <nav aria-label="Filter notifications" className="flex gap-2">
              {tabs.map(({ label, href, current }) => (
                <ButtonLink
                  key={href}
                  href={href}
                  variant={current ? 'primary' : 'secondary'}
                  aria-current={current ? 'true' : undefined}
                >
                  {label}
                </ButtonLink>
              ))}
            </nav>
          </>
        ) : null}
        {messages}
        {items?.map((item) => {
          const href = hrefFor(item)
          const isReview = href?.startsWith('#/approvals')
          return (
            <article
              key={item.id}
              className={`flex flex-col items-start gap-1.5 rounded-xl border border-line p-3.5 ${item.isRead ? 'bg-surface' : 'bg-primary-soft'}`}
            >
              <p
                className={`text-[10px]/[15px] font-semibold ${item.isRead ? 'text-secondary' : 'text-primary'}`}
              >
                {item.isRead ? 'READ' : '● UNREAD'}
              </p>
              <h2 className="text-[15px]/[21px] font-semibold">
                <a href={href} onClick={() => read(item)}>
                  {item.title}
                </a>
              </h2>
              <p className="text-[13px]/[18px] text-secondary">{item.message}</p>
              <time
                dateTime={item.createdAt}
                className="text-[11px]/[15px] text-secondary"
              >
                {formatDateTime(item.createdAt)}
              </time>
              {isReview ? (
                <ButtonLink href={href} onClick={() => read(item)}>
                  Review {item.ticketNumber}
                </ButtonLink>
              ) : (
                !item.isRead && (
                  <Button variant="ghost" onClick={() => read(item)}>
                    Mark as Read
                  </Button>
                )
              )}
            </article>
          )
        })}
        <Pager paging={paging} />
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle="Stay up to date on your tickets and approval requests."
        action={markAll}
      />
      {messages}
      <Card className="overflow-hidden">
        <nav
          aria-label="Filter notifications"
          className="flex gap-3 px-5 py-2"
        >
          {tabs.map(({ label, href, current }) => (
            <ButtonLink
              key={href}
              href={href}
              variant={current ? 'primary' : 'ghost'}
              aria-current={current ? 'true' : undefined}
            >
              {label}
            </ButtonLink>
          ))}
        </nav>
        {items?.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 pt-12 pb-[50px] text-center">
            <Icon as={Bell} className="text-secondary" />
            <h2 className="text-lg/[26px] font-semibold">
              {unreadOnly
                ? 'No unread notifications'
                : 'You’re all caught up'}
            </h2>
            <p className="text-sm/5 text-secondary">
              {unreadOnly
                ? 'New ticket updates will appear here.'
                : 'New notifications will appear here.'}
            </p>
          </div>
        ) : (
          <ul>
            {items?.map((item) => (
              <li
                key={item.id}
                className={`flex min-h-[108px] items-center gap-3.5 border-t border-line px-5 py-4 ${item.isRead ? '' : 'bg-primary-soft'}`}
              >
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${item.isRead ? 'bg-canvas text-secondary' : 'bg-surface text-primary'}`}
                >
                  <Icon as={Bell} />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                  <h2 className="flex items-center gap-2 text-[15px]/[22px] font-semibold">
                    {item.title}
                    {!item.isRead && (
                      <span className="text-[11px]/4 font-medium text-primary">
                        ● Unread
                      </span>
                    )}
                  </h2>
                  <p className="text-sm/5">{item.message}</p>
                  <time
                    dateTime={item.createdAt}
                    className="text-xs/[17px] text-secondary"
                  >
                    {formatDateTime(item.createdAt)}
                  </time>
                </div>
                {!item.isRead && (
                  <Button variant="ghost" onClick={() => read(item)}>
                    Mark as Read
                  </Button>
                )}
                {item.ticketId !== null && (
                  <ButtonLink
                    variant="secondary"
                    href={hrefFor(item)}
                    onClick={() => read(item)}
                  >
                    {item.ticketNumber} →
                  </ButtonLink>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Pager paging={paging} />
    </>
  )
}
