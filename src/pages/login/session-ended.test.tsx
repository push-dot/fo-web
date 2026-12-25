import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { sessionStore } from '../../shared/auth/session'
import { SESSION_ENDED_NOTE } from './constants'
import LoginPage from './login-page'

const render = () =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/login']}>
        <LoginPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )

describe('a session ended by the server', () => {
  it('is said on the sign-in page, and only then', () => {
    expect(render()).not.toContain(SESSION_ENDED_NOTE)
    sessionStore.expire()
    expect(render()).toContain(SESSION_ENDED_NOTE)
    sessionStore.clear()
    expect(render()).not.toContain(SESSION_ENDED_NOTE)
  })
})
