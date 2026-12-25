import { afterEach, describe, expect, it, vi } from 'vitest'
import { dDay } from '../utils/format'
import { MOCK_SWITCHES, mockFetch, mockFit, setMockSwitches } from '../../../src/shared/api/mock'

vi.hoisted(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-21T10:00:00+09:00'))
})

const API = 'http://localhost/api/v1'
const SIGNED = { headers: { Authorization: 'Bearer mock-access' } }

const APP_POSTING_IDS = Array.from({ length: 25 }, (_, at) => `p${at + 1}`)
const APP_PROFILE_IDS = ['me', 'dev', 'u1', 'u2', 'u3', 'u4', 'u5', 'u-haeun', 'u-jihyun']

const UNRENDERED = new Set(['bookmarked', 'applied', 'following', 'offered'])

const rendered = (data: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(data)
      .filter(([key]) => !UNRENDERED.has(key))
      .map(([key, value]) => (key === 'deadline' ? [key, dDay(value as string | null)] : [key, value])),
  )

const read = async (path: string, init?: RequestInit) => {
  const response = await mockFetch(`${API}${path}`, init)
  const body = (await response.json()) as { data?: Record<string, unknown> }
  return { status: response.status, data: body.data ? rendered(body.data) : body }
}

const pinned = async () => {
  const paths = [...APP_POSTING_IDS.map((id) => `/postings/${id}`), ...APP_PROFILE_IDS.map((id) => `/profiles/${id}`), '/auth/me']
  const signed = await Promise.all(paths.map(async (path) => [path, await read(path, SIGNED)] as const))
  const guest = await Promise.all(paths.map(async (path) => [path, await read(path)] as const))
  return JSON.stringify({ signed: Object.fromEntries(signed), guest: Object.fromEntries(guest), fit: mockFit }, null, 2)
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('app WebView data', () => {
  it('stays as fix/web-mock 03f4169 serves it', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-10-21T10:00:00+09:00'))
    vi.stubGlobal('window', { ReactNativeWebView: { postMessage: () => {} } })
    await expect(await pinned()).toMatchFileSnapshot('./__snapshots__/webview-pin.json')
  })

  it('ignores every ms= switch', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-10-21T10:00:00+09:00'))
    vi.stubGlobal('window', { ReactNativeWebView: { postMessage: () => {} } })
    const plain = await pinned()
    setMockSwitches(MOCK_SWITCHES.join(','))
    const switched = await pinned()
    setMockSwitches(null)
    expect(switched).toEqual(plain)
  })
})

describe('app viewer profile', () => {
  it('serves /profiles/dev as 김서준 so the own profile renders as mine', async () => {
    vi.stubGlobal('window', { ReactNativeWebView: { postMessage: () => {} } })
    const [profile, me] = await Promise.all([read('/profiles/dev', SIGNED), read('/auth/me', SIGNED)])
    expect(profile.data).toMatchObject({ userId: 'u1', displayName: '김서준' })
    expect((me.data as { id: string }).id).toBe((profile.data as { userId: string }).userId)
  })
})
