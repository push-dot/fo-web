import { beforeEach, describe, expect, it, vi } from 'vitest'

const authLogout = vi.hoisted(() => vi.fn(async () => undefined))
const store = vi.hoisted(() => ({ session: null as { refreshToken: string } | null }))
vi.mock('../../../../packages/core/api/operations', () => ({ authLogout }))
vi.mock('../../../../packages/core/session/session', () => ({
  sessionStore: {
    load: () => store.session,
    clear: vi.fn(() => {
      store.session = null
    }),
  },
}))

const { signOut } = await import('../api/fetchers')

beforeEach(() => {
  vi.clearAllMocks()
  store.session = { refreshToken: 'rt-1' }
})

describe('signOut', () => {
  it('revokes the refresh token, then drops the session', async () => {
    await signOut()
    expect(authLogout).toHaveBeenCalledWith('rt-1')
    expect(store.session).toBeNull()
  })

  it('still signs out when the revoke fails', async () => {
    authLogout.mockRejectedValueOnce(new Error('offline'))
    await signOut()
    expect(store.session).toBeNull()
  })

  it('skips the revoke for a deleted account', async () => {
    await signOut({ revoke: false })
    expect(authLogout).not.toHaveBeenCalled()
  })
})
