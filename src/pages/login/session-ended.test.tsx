import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'

import { signOut } from '../../features/auth'
import { sessionStore } from '../../shared/auth/session'
import { LOGIN_EMPLOYER_TITLE, LOGIN_PERSONAL_TITLE, SESSION_ENDED_NOTE } from './constants'
import LoginPage from './login-page'

const render = (entry = '/login') =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[entry]}>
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

const COMPANY_TAB = '/login?accountType=EMPLOYER'
const session = (accountType: 'PERSONAL' | 'EMPLOYER') =>
  ({ accessToken: 'at', refreshToken: 'rt', user: { id: 'u1', accountType } }) as unknown as Parameters<typeof sessionStore.save>[0]

describe('the cut-session line', () => {
  afterEach(() => sessionStore.clear())

  it('stays away after the person signs out, or deletes the account here', async () => {
    for (const revoke of [true, false]) {
      sessionStore.save(session('PERSONAL'))
      const leaving = signOut({ revoke })
      if (sessionStore.load()) sessionStore.expire()
      await leaving
      expect(render()).not.toContain(SESSION_ENDED_NOTE)
    }
  })

  it('goes away with a new sign-in and stays away after signing out again', async () => {
    sessionStore.save(session('PERSONAL'))
    sessionStore.expire()
    sessionStore.save(session('PERSONAL'))
    await signOut({ revoke: false })
    expect(render()).not.toContain(SESSION_ENDED_NOTE)
  })

  it('is not on the company tab when a person was cut', () => {
    sessionStore.save(session('PERSONAL'))
    sessionStore.expire()
    expect(render()).toContain(SESSION_ENDED_NOTE)
    expect(render(COMPANY_TAB)).not.toContain(SESSION_ENDED_NOTE)
  })

  it('is on the company tab when a company account was cut', () => {
    sessionStore.save(session('EMPLOYER'))
    sessionStore.expire()
    expect(render(COMPANY_TAB)).toContain(SESSION_ENDED_NOTE)
  })

  it('opens the company tab when a company account was cut', () => {
    sessionStore.save(session('EMPLOYER'))
    sessionStore.expire()
    expect(render()).toContain(LOGIN_EMPLOYER_TITLE)
    expect(render()).toContain(SESSION_ENDED_NOTE)
    expect(render('/login?accountType=PERSONAL')).toContain(LOGIN_PERSONAL_TITLE)
  })
})
