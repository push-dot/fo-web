import {
  meWebNotifications as fetchNotifications,
  meReadNotifications as meReadNotificationsOp,
  meNotice as meNoticeOp,
  meUnreadNotifications as meUnreadNotificationsOp,
} from '../../../shared/api/operations'

export const meWebNotifications = (...args: Parameters<typeof fetchNotifications>) =>
  fetchNotifications(...args)

export const meReadNotifications = (...args: Parameters<typeof meReadNotificationsOp>) =>
  meReadNotificationsOp(...args)

export const meNotice = () => meNoticeOp()

export const meUnreadNotifications = () => meUnreadNotificationsOp()
