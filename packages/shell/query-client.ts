import { ApiError } from '@push/api-client'
import { QueryClient } from '@tanstack/react-query'

export const shouldRetry = (failureCount: number, error: unknown) =>
  !(error instanceof ApiError && error.status < 500) && failureCount < 1

export const queryDefaults = {
  queries: { retry: shouldRetry, staleTime: 30_000, networkMode: 'always', refetchOnReconnect: true },
  mutations: { networkMode: 'always' },
} as const

export const queryClient = new QueryClient({ defaultOptions: queryDefaults })
