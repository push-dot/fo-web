import { useEffect } from 'react'
import { Link } from 'react-router-dom'

import { sessionStore } from '@web/core/session/session'
import StateBlock from '@web/ui/state-block'
import { REMOVED_BODY, REMOVED_TITLE, VERIFY_LINK } from '../constants'

const RemovedNotice = () => {
  useEffect(() => {
    const current = sessionStore.load()
    if (current) sessionStore.save({ ...current, user: { ...current.user, companyId: null, companyRole: null } })
  }, [])

  return (
    <main className="page biz-page">
      <StateBlock
        icon="people"
        title={REMOVED_TITLE}
        description={REMOVED_BODY}
        action={
          <Link className="btn pri sm" to="/employer/verify">
            {VERIFY_LINK}
          </Link>
        }
        boxed
      />
    </main>
  )
}

export default RemovedNotice
