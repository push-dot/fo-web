import type { Session } from '@push/api-client'
import { expect, it, vi } from 'vitest'

vi.hoisted(() => {
  const stored = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => void stored.set(key, value), removeItem: (key: string) => void stored.delete(key) })
})

const { sessionStore } = await import('@web/core/session/session')
const { queryClient } = await import('./query-client')
await import('./providers')

const as = (id: string) => ({ accessToken: 't', refreshToken: 'r', user: { id, accountType: 'EMPLOYER' } }) as Session

it('drops what was read for one account when another signs in', () => {
  sessionStore.save(as('first'))
  queryClient.setQueryData(['company'], 'first company')
  sessionStore.save(as('first'))
  expect(queryClient.getQueryData(['company'])).toBe('first company')
  sessionStore.save(as('second'))
  expect(queryClient.getQueryData(['company'])).toBeUndefined()
})
