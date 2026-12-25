import { afterEach, describe, expect, it, vi } from 'vitest'

const session = { accessToken: 'a-1', refreshToken: 'r-1', expiresIn: 900, user: { id: 'u1', displayName: '김', locale: 'ko', accountType: 'PERSONAL', companyId: null, companyRole: null } }

const afterRefresh = async (refreshAnswer: () => Promise<Response>) => {
  const items = new Map([['push-web-session', JSON.stringify(session)]])
  const storage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  }
  vi.stubGlobal('window', { localStorage: storage, sessionStorage: storage, location: { search: '' }, addEventListener: () => {} })
  vi.stubGlobal('localStorage', storage)
  vi.stubGlobal('sessionStorage', storage)
  vi.stubGlobal('location', { search: '', href: 'http://localhost/' })
  const sent: (AbortSignal | null | undefined)[] = []
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input)
    if (!url.endsWith('/auth/refresh')) return new Response('{}', { status: 401 })
    sent.push(init?.signal)
    return refreshAnswer()
  })
  vi.resetModules()
  const { http } = await import('./client')
  const { sessionStore } = await import('../session/session')
  await http.get('me').catch(() => {})
  return { kept: sessionStore.load()?.accessToken, sent }
}

describe('session refresh on a bad network', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('stays signed in when the answer is not JSON', async () => {
    const { kept } = await afterRefresh(async () => new Response('<html>sign in to the wifi</html>', { status: 200 }))
    expect(kept).toBe('a-1')
  })

  it('stays signed in when the request breaks off, and gives it a time limit', async () => {
    const { kept, sent } = await afterRefresh(() => Promise.reject(new TypeError('network')))
    expect(kept).toBe('a-1')
    expect(sent[0]).toBeInstanceOf(AbortSignal)
  })

  it('still signs out when the server refuses the refresh', async () => {
    const { kept } = await afterRefresh(async () => new Response('{}', { status: 401 }))
    expect(kept).toBeUndefined()
  })
})
