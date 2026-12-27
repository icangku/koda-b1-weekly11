import type { Notification, Page } from '../types'
import { api, type Query } from './client'

export const getNotifications = (query: Query) =>
  api.get<Page<Notification>>('/notifications', query)

export const getUnreadCount = async () =>
  (await api.get<{ unreadCount: number }>('/notifications/unread-count'))
    .unreadCount

export const markAsRead = (id: number) => api.patch(`/notifications/${id}/read`)
export const markAllAsRead = () => api.patch('/notifications/read-all')
