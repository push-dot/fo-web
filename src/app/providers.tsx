import { ApiError } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { sessionStore } from '../shared/auth/session'
import AiConsentHost from './ai-consent-host'
import OutsideBrowserHost from './outside-browser-host'

export const shouldRetry = (failureCount: number, error: unknown) =>
  !(error instanceof ApiError && error.status < 500) && failureCount < 1

export const queryDefaults = {
  queries: { retry: shouldRetry, staleTime: 30_000, networkMode: 'always', refetchOnReconnect: true },
  mutations: { networkMode: 'always' },
} as const

const queryClient = new QueryClient({ defaultOptions: queryDefaults })

sessionStore.subscribe(() => {
  if (!sessionStore.load()) queryClient.clear()
})

const Providers = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    {children}
    <AiConsentHost />
    <OutsideBrowserHost />
  </QueryClientProvider>
)

export default Providers
