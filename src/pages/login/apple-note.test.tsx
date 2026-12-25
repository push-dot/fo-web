import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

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
