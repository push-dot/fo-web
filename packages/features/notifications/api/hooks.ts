import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { meNotice, meWebNotifications, meReadNotifications, meUnreadNotifications } from './fetchers'
import type { WebNotification } from '@push/api-client'
import { useNavigate } from 'react-router-dom'
import { reportOnce } from '@web/core/monitoring'
import { useSession } from '@web/core/session/use-session'
import { notificationPath } from '../utils/notification-path'
import { unanswered } from '@web/core/utils/server-reason'
import { NOTIFICATION_READ_FAILED, NOTIFICATION_READ_UNKNOWN } from '../constants'
import { usePagedList } from '@web/core/utils/use-paged-list'

export const useNotifications = (enabled = true) =>
  usePagedList(['notifications'], meWebNotifications, enabled)

export const useUnreadCount = (enabled = true) =>
  useQuery({ queryKey: ['notifications', 'unread'], queryFn: () => meUnreadNotifications(), enabled })

export const useHasUnread = (items: WebNotification[]) => {
  const counted = useUnreadCount().data ?? 0
  return counted > 0 || items.some((notice) => !notice.readAt)
}

export const useCurrentNotice = (enabled = true) =>
  useQuery({ queryKey: ['notifications', 'notice'], queryFn: () => meNotice(), enabled })

export const useNoticeActions = (afterOpen?: () => void) => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const company = useSession()?.user.accountType === 'EMPLOYER'
  const read = useMutation({
    mutationFn: (ids: string[] | 'all') => meReadNotifications(ids),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
    onError: (error) => {
      if (unanswered(error)) void queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
  const stays = (notice: WebNotification) => notificationPath(notice, company) === null
  const open = async (notice: WebNotification) => {
    await read.mutateAsync([notice.id]).catch((error) => reportOnce('notice not marked read', error))
    const path = notificationPath(notice, company)
    if (!path) return
    afterOpen?.()
    navigate(path)
  }
  const readAll = (onFailed: (message: string) => void) =>
    read.mutate('all', { onError: (error) => onFailed(unanswered(error) ? NOTIFICATION_READ_UNKNOWN : NOTIFICATION_READ_FAILED) })
  return { read, readAll, open, stays }
}
