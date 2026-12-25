import { ApiError, type Session } from '@push/api-client'

import { isMock, isWebView } from '../utils/bridge'
import { withTimeout } from '../utils/with-timeout'

export const cookieSessionOn = (flag: unknown, notWeb: boolean) => flag === '1' && !notWeb

export const cookieSession = cookieSessionOn(import.meta.env.VITE_COOKIE_SESSION, isMock() || isWebView())

export const CSRF_HEADER = 'x-csrf'
const REFRESH_TIMEOUT_MS = 15_000

const addressOf = (input: RequestInfo | URL) =>
  typeof input === 'string' ? input : input instanceof URL ? input.href : input.url

export const cookieFetch =
  (transport: typeof fetch): typeof fetch =>
  (input, init) => {
    if (!new URL(addressOf(input), 'http://localhost').pathname.includes('/auth/')) return transport(input, init)
    const request = new Request(input, { ...init, credentials: 'include' })
    request.headers.set(CSRF_HEADER, '1')
    return transport(request)
  }

export const refreshFromCookie = (url: string, transport: typeof fetch): Promise<Session | null> =>
  withTimeout(REFRESH_TIMEOUT_MS, async (signal) => {
    const response = await cookieFetch(transport)(url, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: '{}',
      signal,
    })
    if (response.status === 401 || response.status === 403) return null
    if (!response.ok) throw new ApiError('refresh failed', 'HTTP_ERROR', response.status)
    const body = (await response.json()) as { data?: Session }
    return body.data?.accessToken ? body.data : null
  })
