import { afterEach, describe, expect, it, vi } from 'vitest'

const store = () => {
  const items = new Map<string, string>()
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  }
}

const booted = async (answer: Response) => {
  const local = store()
  vi.stubGlobal('localStorage', local)
  vi.stubGlobal('sessionStorage', store())
  vi.stubGlobal('fetch', vi.fn(async () => answer))
  vi.stubEnv('VITE_COOKIE_SESSION', '1')
  vi.resetModules()
  const { restoreSession } = await import('./client')
  const { sessionStore } = await import('../session/session')
  await restoreSession()
  return { sessionStore, local }
}

describe('restoreSession in cookie mode', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('stays signed out when a visitor has no cookie', async () => {
    const { sessionStore } = await booted(new Response('{}', { status: 401 }))

    expect(sessionStore.load()).toBeNull()
  })

  it('brings the session back from the cookie, with nothing in localStorage', async () => {
    const session = { accessToken: 'a-1', expiresIn: 900, user: { id: 'u1', displayName: '김', locale: 'ko', accountType: 'EMPLOYER', companyId: null, companyRole: null } }

    const { sessionStore, local } = await booted(new Response(JSON.stringify({ data: session })))

    expect(sessionStore.load()?.accessToken).toBe('a-1')
    expect([...local.items.keys()]).not.toContain('push-session')
    expect([...local.items.values()].join('')).not.toContain('a-1')
  })
})
