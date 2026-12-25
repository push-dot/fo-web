// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { savePkceVerifier } from '../../shared/auth/pkce'
import { saveReturnTo, takeReturnTo } from '../../shared/auth/return-path'
import CallbackPage from './callback-page'
import LoginPage from './login-page'

const LoginAt = () => {
  const location = useLocation()
  return (
    <>
      <output>{location.search}</output>
      <LoginPage />
    </>
  )
}

describe('callback page', () => {
  it('explains workspace-only google login when the server rejects a personal account', async () => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    const host = document.createElement('div')
    const root = createRoot(host)
    await act(async () => {
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter initialEntries={['/auth/callback?error=EMPLOYER_WORKSPACE_REQUIRED']}>
            <Routes>
              <Route path="/auth/callback" element={<CallbackPage />} />
              <Route path="/login" element={<LoginAt />} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>,
      )
    })
    expect(host.querySelector('output')?.textContent).toBe('?accountType=EMPLOYER')
    expect(host.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe('Google 로그인에 실패했어요')
    expect(host.textContent).toContain('Google 로그인에 실패했어요')
    expect(host.textContent).toContain('기업 계정은 회사 Google Workspace 계정으로만 로그인할 수 있어요.')
    act(() => root.unmount())
  })

  it('goes to login without a dialog when no login was started', async () => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    const host = document.createElement('div')
    const root = createRoot(host)
    await act(async () => {
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter initialEntries={['/auth/callback']}>
            <Routes>
              <Route path="/auth/callback" element={<CallbackPage />} />
              <Route path="/login" element={<LoginAt />} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>,
      )
    })
    expect(host.querySelector('output')).not.toBeNull()
    expect(host.querySelector('[role="dialog"]')).toBeNull()
    act(() => root.unmount())
  })

  const comeBack = async (error: string) => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    sessionStorage.setItem('push-oauth-pending', JSON.stringify({ provider: 'github', accountType: 'EMPLOYER' }))
    savePkceVerifier('verifier')
    saveReturnTo('/postings/1')
    const host = document.createElement('div')
    const root = createRoot(host)
    await act(async () => {
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter initialEntries={[`/auth/callback?error=${error}&state=s`]}>
            <Routes>
              <Route path="/auth/callback" element={<CallbackPage />} />
              <Route path="/login" element={<LoginAt />} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>,
      )
    })
    const seen = {
      search: host.querySelector('output')?.textContent,
      dialog: host.querySelector('[role="dialog"]')?.getAttribute('aria-label') ?? null,
      wanted: takeReturnTo(),
    }
    act(() => root.unmount())
    return seen
  }

  it('shows the sign-in page quietly after a cancel and keeps the wanted page', async () => {
    expect(await comeBack('SIGN_IN_CANCELLED')).toEqual({ search: '?accountType=EMPLOYER', dialog: null, wanted: '/postings/1' })
  })

  it('says sign-in failed on a provider error', async () => {
    expect(await comeBack('PROVIDER_ERROR')).toEqual({ search: '?accountType=EMPLOYER', dialog: 'GitHub 로그인에 실패했어요', wanted: '/postings/1' })
  })

  it('says it is signing in while the server has not answered', async () => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    savePkceVerifier('verifier')
    vi.stubGlobal('fetch', () => new Promise(() => {}))
    const host = document.createElement('div')
    const root = createRoot(host)
    await act(async () => {
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter initialEntries={['/auth/callback?code=c&state=s']}>
            <CallbackPage />
          </MemoryRouter>
        </QueryClientProvider>,
      )
    })
    expect(host.querySelector('[role="status"]')?.textContent).toBe('로그인하고 있어요')
    act(() => root.unmount())
    vi.unstubAllGlobals()
  })
})
