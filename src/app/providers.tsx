import { QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { sessionStore } from '../shared/auth/session'
import AiConsentHost from './ai-consent-host'
import OutsideBrowserHost from './outside-browser-host'
import { queryClient } from './query-client'

let owner = sessionStore.load()?.user?.id

sessionStore.subscribe(() => {
  const next = sessionStore.load()?.user?.id
  if (!next) queryClient.clear()
  else if (owner && owner !== next) void queryClient.resetQueries()
  owner = next
})

const Providers = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    {children}
    <AiConsentHost />
    <OutsideBrowserHost />
  </QueryClientProvider>
)

export default Providers
