import type { WebNotification } from '@push/api-client'

import { relativeTime } from '../../../shared/utils/format'
import { NOTIFICATION_KIND } from '../constants'

type NoticeRowProps = { notice: WebNotification; onOpen: (notice: WebNotification) => void; stays?: boolean }

const NoticeRow = ({ notice, onOpen, stays = false }: NoticeRowProps) => {
  const done = stays && !!notice.readAt
  const kind = NOTIFICATION_KIND[notice.type] ?? NOTIFICATION_KIND.NOTICE
  return (
    <button
      type="button"
      className={['notif-row', notice.readAt ? 'read' : '', stays ? 'stays' : ''].filter(Boolean).join(' ')}
      aria-disabled={done || undefined}
      onClick={() => (done ? undefined : onOpen(notice))}
    >
      <span className="notif-ic" style={{ background: kind.color }} aria-hidden="true">
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={kind.path} />
        </svg>
      </span>
      <span className="notif-copy">
        <span className={notice.readAt ? 'b2 w6' : 'b2 w7'}>{notice.title}</span>
        <span className="c1 t3">{notice.body}</span>
      </span>
      <span className="c2 t3">{relativeTime(notice.createdAt)}</span>
    </button>
  )
}

export default NoticeRow
