// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { sessionStore } from '@web/core/session/session'
import RequireAuth from './require-auth'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const signIn = (accountType: 'PERSONAL' | 'EMPLOYER') =>
  sessionStore.save({ accessToken: 'a', refreshToken: 'r', expiresIn: 900, user: { id: 'u', displayName: '다솜', locale: 'ko', accountType, companyId: null, companyRole: null } })

const open = async (path: string) => {
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route element={<RequireAuth />}>
              <Route path="/employer/*" element={<p>company page</p>} />
            </Route>
            <Route path="/login" element={<p>login page</p>} />
            <Route path="/employer/verify" element={<p>verify page</p>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    ),
  )
  return container
}

afterEach(() => {
  sessionStore.clear()
  document.body.innerHTML = ''
})

describe('RequireAuth on a company address', () => {
  it('tells a personal account the page is for company accounts', async () => {
    signIn('PERSONAL')
    const page = await open('/employer/postings')
    expect(page.querySelector('h1')?.textContent).toBe('기업 계정으로 볼 수 있는 화면이에요')
    expect(page.querySelector('a[href="/signup?accountType=EMPLOYER"]')).not.toBeNull()
    expect(page.querySelector('a[href="/"]')?.textContent).toBe('홈으로 가기')
    expect(page.textContent).not.toContain('company page')
  })

  it('still sends a visitor who is not signed in to the login page', async () => {
    const page = await open('/employer/postings')
    expect(page.textContent).toContain('login page')
  })
})
