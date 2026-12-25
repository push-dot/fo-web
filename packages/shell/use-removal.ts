import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ComponentType } from 'react'
import { useLocation } from 'react-router-dom'

import { reportOnce } from '@web/core/monitoring'
import { useSession } from '@web/core/session/use-session'

export const useRemoval = () => {
  const client = useQueryClient()
  const session = useSession()
  const { pathname } = useLocation()
  const [removed, setRemoved] = useState<{ at: string; Notice: ComponentType } | null>(null)
  const member = session?.user.accountType === 'EMPLOYER' && Boolean(session.user.companyId)
  const path = useRef(pathname)
  path.current = pathname
  if (removed && removed.at !== pathname) setRemoved(null)

  useEffect(() => {
    if (!member) return
    let left = false
    let stop: (() => void) | undefined
    import('@web/features/company').then(
      ({ watchMembership, RemovedNotice }) => {
        if (!left) stop = watchMembership(client, () => setRemoved({ at: path.current, Notice: RemovedNotice }))
      },
      (error) => reportOnce('membership watch not loaded', error),
    )
    return () => {
      left = true
      stop?.()
    }
  }, [client, member])

  return removed?.at === pathname ? removed.Notice : null
}
