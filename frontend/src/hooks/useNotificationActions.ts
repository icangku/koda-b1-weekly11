import { markAllAsRead, markAsRead } from '../api/notifications'
import { useUser } from '../auth/authContext'
import type { Notification } from '../types'
import { useRefresh } from './queries'
import { useAction } from './useAction'

export function useNotificationActions() {
  const { role } = useUser()
  const refresh = useRefresh()
  const { run, pending, error } = useAction()

  return {
    pending,
    error,
    /** Page of the notification; undefined when its ticket was deleted. */
    hrefFor: ({ ticketId, type }: Notification) =>
      ticketId === null
        ? undefined
        : role === 'SUPERVISOR' && type === 'APPROVAL_REQUESTED'
          ? `#/approvals/${ticketId}`
          : `#/tickets/${ticketId}`,
    read(item: Notification) {
      if (!item.isRead)
        void run(async () => {
          await markAsRead(item.id)
          await refresh('notifications')
        })
    },
    readAll: () =>
      void run(async () => {
        await markAllAsRead()
        await refresh('notifications')
      }),
  }
}
