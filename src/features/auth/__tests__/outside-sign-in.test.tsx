// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { peekReturnTo, takeReturnTo } from '@web/core/session/return-path'
import { useNextParam, useOAuthStart } from '../hooks'

const api = vi.hoisted(() => ({ start: vi.fn(), ask: vi.fn() }))

vi.mock('../api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/fetchers')>()),
  authStart: api.start,
}))
vi.mock('../../../../packages/core/utils/outside-store', () => ({ askToOpenOutside: api.ask }))

const run = async (path: string) => {
  let start: ReturnType<typeof useOAuthStart>['start'] | undefined
  const Probe = () => {
    useNextParam()
    start = useOAuthStart().start
    return null
  }
  const root = createRoot(document.createElement('div'))
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={[path]}>
          <Probe />
        </MemoryRouter>
      </QueryClientProvider>,
    ),
  )
  return start!
}

afterEach(() => {
  takeReturnTo()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('sign-in inside another app', () => {
  it('does not start Google inside KakaoTalk', async () => {
    vi.stubGlobal('navigator', { userAgent: 'iPhone KAKAOTALK 25.8.0' })
    const start = await run('/login')
    await act(() => start('google', 'EMPLOYER'))
    expect(api.ask).toHaveBeenCalledWith('EMPLOYER')
    expect(api.start).not.toHaveBeenCalled()
  })

  it('can be pressed again after coming back from Google with the back button', async () => {
    api.start.mockReturnValue(new Promise(() => {}))
    let oauth: ReturnType<typeof useOAuthStart> | undefined
    const Probe = () => {
      oauth = useOAuthStart()
      return null
    }
    const root = createRoot(document.createElement('div'))
    await act(async () =>
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter>
            <Probe />
          </MemoryRouter>
        </QueryClientProvider>,
      ),
    )
    await act(async () => void oauth!.start('github', 'PERSONAL'))
    expect(oauth!.pending).toBe(true)
    act(() => void window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true })))
    expect(oauth!.pending).toBe(false)
    act(() => root.unmount())
  })

  it('remembers the page the address asks for', async () => {
    await run('/login?next=%2Fpostings%2F1')
    expect(peekReturnTo()).toBe('/postings/1')
  })

  it('ignores another site in the address', async () => {
    await run('/login?next=https%3A%2F%2Fevil.example')
    expect(peekReturnTo()).toBe('/')
  })
})
