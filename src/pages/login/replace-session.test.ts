// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

const cookie = vi.hoisted(() => ({ on: false }))
const logout = vi.hoisted(() => vi.fn(async () => undefined))
vi.mock('../../../packages/core/session/cookie-session', async (original) => ({
  ...(await original<object>()),
  get cookieSession() {
    return cookie.on
  },
}))
vi.mock('../../../packages/core/api/operations', () => ({ authLogout: logout }))

const { replaceSession } = await import('./replace-session')
const { sessionStore } = await import('@web/core/session/session')
const session = (id: string) => ({ accessToken: id, refreshToken: `refresh-${id}`, user: { id } }) as never

describe('replaceSession', () => {
  beforeEach(() => {
    logout.mockClear()
    sessionStore.save(session('old'))
  })

  it('revokes the old refresh token and keeps the new session', async () => {
    cookie.on = false
    await replaceSession(session('new'))
    expect(logout).toHaveBeenCalledWith('refresh-old')
    expect(sessionStore.load()?.user.id).toBe('new')
  })

  it('does not log out with a cookie session, where that would end the new one', async () => {
    cookie.on = true
    await replaceSession(session('new'))
    expect(logout).not.toHaveBeenCalled()
    expect(sessionStore.load()?.user.id).toBe('new')
  })
})
