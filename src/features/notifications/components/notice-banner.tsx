import { useState } from 'react'
import { Link } from 'react-router-dom'

import Icon from '../../../shared/ui/icon'
import { useCurrentNotice } from '../api/hooks'
import { NOTICE_ACTION, NOTICE_CLOSE, NOTICE_PATH } from '../constants'
import { readDismissedNotice, saveDismissedNotice, visibleNotice } from '../utils/notice'

const NoticeBanner = () => {
  const current = useCurrentNotice()
  const [dismissed, setDismissed] = useState(readDismissedNotice)
  const notice = visibleNotice(current.data, dismissed)
  if (!notice) return null
  const close = () => {
    saveDismissedNotice(notice.key)
    setDismissed(notice.key)
  }
  return (
    <div className="notice-banner" role="status">
      <p className="notice-banner-text">{notice.title}</p>
      <Link to={NOTICE_PATH} className="notice-banner-action">
        {NOTICE_ACTION}
      </Link>
      <button type="button" className="notice-banner-close" aria-label={NOTICE_CLOSE} onClick={close}>
        <Icon name="close" size={18} />
      </button>
    </div>
  )
}

export default NoticeBanner
