import { QueryClientProvider } from '@tanstack/react-query'
import { useEffect, type ReactNode } from 'react'

import { sessionStore } from '../shared/auth/session'
import { useSession } from '../shared/auth/use-session'
import { forgetStored } from '../shared/utils/stored-detail'
import AiConsentHost from './ai-consent-host'
import OutsideBrowserHost from './outside-browser-host'
import { queryClient } from './query-client'

let owner = sessionStore.load()?.user?.id

const forget = () => {
  forgetStored()
  queryClient.getMutationCache().clear()
  const cache = queryClient.getQueryCache()
  for (const query of cache.findAll()) {
    if (query.getObserversCount()) query.reset()
    else cache.remove(query)
  }
}

sessionStore.subscribe(() => {
  const next = sessionStore.load()?.user?.id
  if (owner && owner !== next) forget()
  owner = next
})

const Providers = ({ children }: { children: ReactNode }) => {
  const userId = useSession()?.user?.id
  useEffect(() => {
    void queryClient.refetchQueries({ type: 'active', predicate: ({ state }) => state.status === 'pending' && state.fetchStatus === 'idle' })
  }, [userId])
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <AiConsentHost />
      <OutsideBrowserHost />
    </QueryClientProvider>
  )
}

export default Providers
