import type { BlockedUser, ListEnvelope } from '@push/api-client'

import { dateLabel, koreaDay } from '../../../shared/utils/format'

export const blockedCount = (total: number | undefined) => (total === undefined ? '' : `${total}명`)

export const blockedLine = (createdAt: string, now = new Date()) => {
  const year = koreaDay(createdAt).slice(0, 4)
  const day = dateLabel(createdAt)
  return `${year === koreaDay(now).slice(0, 4) ? day : `${year}년 ${day}`} 차단`
}

export const withoutBlocked = (envelope: ListEnvelope<BlockedUser> | undefined, userId: string) => {
  if (!envelope) return envelope
  const data = envelope.data.filter((item) => item.user.id !== userId)
  const removed = envelope.data.length - data.length
  return { ...envelope, data, page: { ...envelope.page, total: envelope.page.total === undefined ? undefined : envelope.page.total - removed } }
}
