import type { WebNotification } from '@push/api-client'

import { APPLICATION_PAGE_OFFERED } from '../../../shared/config/application-page'
import { NOTICE_PATH } from '../constants'

const APPLICATION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const notificationPath = (notice: Pick<WebNotification, 'type' | 'target'>, company = false) => {
  const comment = (notice.target as { commentId?: string } | undefined)?.commentId
  if (notice.target?.kind === 'post') return `/posts/${notice.target.id}${comment ? `#comment-${comment}` : ''}`
  if (notice.type === 'NOTICE' || notice.target?.kind === 'notice') return NOTICE_PATH
  if (!notice.target) return null
  if (APPLICATION_PAGE_OFFERED && !company && notice.type === 'APPLICATION_STAGE' && APPLICATION_ID.test(notice.target.id)) return `/applications/${notice.target.id}`
  if (notice.type === 'APPLICATION_STAGE' || notice.target.kind === 'activity') return '/me?tab=activity&chip=applications'
  if (notice.target.kind === 'calendar') return '/me?tab=activity&chip=calendar'
  if (notice.target.kind === 'posting') return `/postings/${notice.target.id}`
  if (notice.target.kind === 'offer') return `/offers/${notice.target.id}`
  if (notice.target.kind === 'conversation' && company) return `/employer/chat/${notice.target.id}`
  return null
}
