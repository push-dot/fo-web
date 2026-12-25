import { ApiError } from '@push/api-client'
import { onlineManager, QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'

import { queryDefaults, shouldRetry } from './query-client'

describe('shouldRetry', () => {
  it('never retries a 4xx', () => {
    expect(shouldRetry(0, new ApiError('no', 'NOT_FOUND', 404))).toBe(false)
  })
  it('retries a 5xx or network error once', () => {
    expect(shouldRetry(0, new ApiError('x', 'INTERNAL', 503))).toBe(true)
    expect(shouldRetry(0, new TypeError('fetch failed'))).toBe(true)
    expect(shouldRetry(1, new TypeError('fetch failed'))).toBe(false)
  })
})

describe('without a network', () => {
  it('fails a request instead of pausing it, so a page never looks empty or loads for ever', async () => {
    onlineManager.setOnline(false)
    const client = new QueryClient({ defaultOptions: queryDefaults })
    const offline = () => Promise.reject(new ApiError('offline', 'NETWORK_ERROR', 0))
    const answer = client.fetchQuery({ queryKey: ['x'], queryFn: offline, retry: false })
    await expect(Promise.race([answer, new Promise((resolve) => setTimeout(() => resolve('paused'), 100))])).rejects.toThrow('offline')
    onlineManager.setOnline(true)
  })
})
