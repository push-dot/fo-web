import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { APPLE_APP_NOTE } from './constants'
import LoginPage from './login-page'
import SignupPage from './signup-page'

const render = (entry: string, page: ReactNode) =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[entry]}>{page}</MemoryRouter>
    </QueryClientProvider>,
  )

describe('Apple sign-in on the web', () => {
  it('is not offered, and the personal sign-in tab says where to go', () => {
    const html = render('/login', <LoginPage />)
    expect(html).not.toContain('Apple로 시작하기')
    expect(html).toContain(APPLE_APP_NOTE)
  })

  it('leaves the company tab and sign-up without the line', () => {
    expect(render('/login?accountType=EMPLOYER', <LoginPage />)).not.toContain(APPLE_APP_NOTE)
    const signup = render('/signup', <SignupPage />)
    expect(signup).not.toContain('Apple로 시작하기')
    expect(signup).not.toContain(APPLE_APP_NOTE)
  })
})

describe('Apple sign-in switched on', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('shows the button on sign-in and sign-up and drops the app line', () => {
    vi.stubEnv('VITE_APPLE_SIGN_IN_LIVE', '1')
    const login = render('/login', <LoginPage />)
    expect(login).toContain('Apple로 시작하기')
    expect(login).not.toContain(APPLE_APP_NOTE)
    expect(render('/signup', <SignupPage />)).toContain('Apple로 시작하기')
  })

  it('never offers it to a company', () => {
    vi.stubEnv('VITE_APPLE_SIGN_IN_LIVE', '1')
    expect(render('/login?accountType=EMPLOYER', <LoginPage />)).not.toContain('Apple')
    expect(render('/signup?accountType=EMPLOYER', <SignupPage />)).not.toContain('Apple')
  })
})
