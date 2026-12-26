import { lazy, Suspense, useState, useSyncExternalStore, type ReactNode } from 'react'

import { reportOnce } from '@web/core/monitoring'
import { sessionStore } from '@web/core/session/session'

const RestoredNotice = lazy((): Promise<{ default: () => ReactNode }> =>
  import('./restored-notice').catch((error: unknown) => {
    reportOnce('restored notice not loaded', error)
    return { default: () => null }
  }),
)

const RestoredNoticeHost = () => {
  const back = useSyncExternalStore(sessionStore.subscribe, sessionStore.cameBack, () => false)
  const [needed, setNeeded] = useState(false)
  if (back && !needed) setNeeded(true)
  return needed ? (
    <Suspense fallback={null}>
      <RestoredNotice />
    </Suspense>
  ) : null
}

export default RestoredNoticeHost
