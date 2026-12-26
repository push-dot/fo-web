import { useEffect, useSyncExternalStore } from 'react'

import { sessionStore } from '@web/core/session/session'
import Toast, { useToast } from '@web/ui/toast'
import { RESTORED_NOTE } from './shell-texts'

const RestoredNotice = () => {
  const back = useSyncExternalStore(sessionStore.subscribe, sessionStore.cameBack, () => false)
  const { message, show } = useToast()
  useEffect(() => {
    if (!back) return
    sessionStore.cameBackSaid()
    show(RESTORED_NOTE)
  }, [back, show])
  return <Toast message={message} />
}

export default RestoredNotice
