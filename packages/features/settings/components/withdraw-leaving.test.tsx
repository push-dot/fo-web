// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { signOut } from '@web/auth'
import { leaving, sessionStore } from '@web/core/session/session'
import { LEFT_UNSURE_NOTE, SESSION_ENDED_NOTE } from '@web/pages/login/constants'
import LoginPage from '@web/pages/login/login-page'
import RequireAuth from '@web/shell/require-auth'
import { click, currentPath, data, mount, refusal, shown, unmount, until } from '@web/testing/test/screen'
import { DELETE_UNCONFIRMED, REAUTH, WITHDRAW_CONFIRM } from '../constants'
import WithdrawDialog from './withdraw-dialog'

type Answer = 'lost' | { status?: number; body?: unknown }

const person = (accountType: 'PERSONAL' | 'EMPLOYER') => ({
  accessToken: 'at',
  refreshToken: 'rt',
  expiresIn: 900,
  user: { id: 'u1', displayName: '김서준', locale: 'ko' as const, accountType, companyId: null, companyRole: null },
})

const alive = data({ id: 'u1' })
const dead = refusal(401, 'UNAUTHORIZED')
const revoked = refusal(401, 'REFRESH_REVOKED')

const server = (routes: Record<string, Answer[]>) => {
  const calls: string[] = []
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init)
    const call = `${request.method} ${new URL(request.url).pathname.replace(/^.*\/api\/v1\//, '')}`
    calls.push(call)
    const answers = routes[call] ?? [refusal(404, 'NOT_FOUND')]
    const answer = answers.length > 1 ? answers.shift()! : answers[0]!
    if (answer === 'lost') throw new TypeError('Failed to fetch')
    const status = answer.status ?? 200
    return new Response(status === 204 ? null : JSON.stringify(answer.body ?? {}), { status, headers: { 'Content-Type': 'application/json' } })
  })
  return calls
}

const open = () =>
  mount(
    <Routes>
      <Route element={<RequireAuth />}>
        <Route path="/settings" element={<WithdrawDialog subscriptionNote={false} onClose={() => {}} />} />
      </Route>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/jobs" element={<p>jobs</p>} />
    </Routes>,
    '/settings',
  )

const press = () => click(WITHDRAW_CONFIRM)
const says = (text: string) => until(() => expect(shown()).toContain(text))
const button = () => [...document.querySelectorAll('button')].find((item) => item.textContent?.trim() === WITHDRAW_CONFIRM)!

describe.each(['PERSONAL', 'EMPLOYER'] as const)('a deletion with no answer (%s)', (accountType) => {
  beforeEach(() => sessionStore.save(person(accountType)))

  afterEach(() => {
    unmount()
    sessionStore.clear()
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('says it is not confirmed when the sign-in lives, and works again', async () => {
    const calls = server({ 'DELETE me': ['lost', { status: 204 }], 'GET auth/me': [alive] })
    await open()
    await press()
    await says(DELETE_UNCONFIRMED)
    expect(calls).toEqual(['DELETE me', 'GET auth/me'])
    expect(button().disabled).toBe(false)
    await press()
    await until(() => expect(sessionStore.load()).toBeNull())
    expect(shown()).not.toContain(LEFT_UNSURE_NOTE)
  })

  it('goes to sign-in with the note when the sign-in is gone', async () => {
    const calls = server({ 'DELETE me': ['lost'], 'GET auth/me': [dead], 'POST auth/refresh': [revoked] })
    await open()
    await press()
    await says(LEFT_UNSURE_NOTE)
    expect(shown()).not.toContain(SESSION_ENDED_NOTE)
    expect(calls).toEqual(['DELETE me', 'GET auth/me', 'POST auth/refresh'])
  })

  it.each([
    ['the reading is lost too', { 'GET auth/me': ['lost'] }],
    ['the refresh is lost', { 'GET auth/me': [dead], 'POST auth/refresh': ['lost'] }],
  ] satisfies [string, Record<string, Answer[]>][])('keeps the first text when %s, then says it on the second press', async (_, rest) => {
    const routes: Record<string, Answer[]> = { 'DELETE me': ['lost', dead], ...structuredClone(rest) }
    server(routes)
    await open()
    await press()
    await says(DELETE_UNCONFIRMED)
    expect(sessionStore.load()).not.toBeNull()
    routes['POST auth/refresh'] = [revoked]
    await press()
    await says(LEFT_UNSURE_NOTE)
  })

  it('says it on a second press even after the reading found the sign-in alive', async () => {
    server({ 'DELETE me': ['lost', dead], 'GET auth/me': [alive], 'POST auth/refresh': [revoked] })
    await open()
    await press()
    await says(DELETE_UNCONFIRMED)
    await press()
    await says(LEFT_UNSURE_NOTE)
  })

  it('keeps a real refusal as it is', async () => {
    server({ 'DELETE me': ['lost', refusal(403, 'REAUTH_REQUIRED')], 'GET auth/me': ['lost'] })
    await open()
    await press()
    await says(DELETE_UNCONFIRMED)
    await press()
    await says(REAUTH.title)
    sessionStore.expire()
    await says(SESSION_ENDED_NOTE)
    expect(shown()).not.toContain(LEFT_UNSURE_NOTE)
  })

  const cut = async () => {
    server({ 'DELETE me': ['lost'], 'GET auth/me': [dead], 'POST auth/refresh': [revoked] })
    await open()
    await press()
    await says(LEFT_UNSURE_NOTE)
  }
  const reload = () =>
    renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/login']}>
          <LoginPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

  it('keeps the note after a reload', async () => {
    await cut()
    expect(reload()).toContain(LEFT_UNSURE_NOTE)
    expect(Object.values(sessionStorage).join('')).not.toContain('u1')
  })

  it('drops the note once the person leaves the page', async () => {
    await cut()
    unmount()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(reload()).not.toContain(LEFT_UNSURE_NOTE)
  })

  it('does not show it to the next person in this tab', async () => {
    await cut()
    unmount()
    sessionStore.save(person(accountType))
    await signOut({ revoke: false })
    expect(reload()).not.toContain(LEFT_UNSURE_NOTE)
  })

  const Replaced = () => {
    const [view, setView] = useState(0)
    return (
      <>
        <button type="button" onClick={() => setView(1)}>
          replace
        </button>
        <LoginPage key={view} />
      </>
    )
  }

  it('keeps the note while one view of the sign-in page takes the place of another', async () => {
    sessionStore.expire()
    leaving.note()
    await mount(
      <StrictMode>
        <Replaced />
      </StrictMode>,
      '/login',
    )
    await click('replace')
    expect(shown()).toContain(LEFT_UNSURE_NOTE)
    expect(reload()).toContain(LEFT_UNSURE_NOTE)
  })

  it('does not show it when the sign-in was ended by hand', async () => {
    server({ 'DELETE me': ['lost'], 'GET auth/me': ['lost'] })
    await open()
    await press()
    await says(DELETE_UNCONFIRMED)
    unmount()
    await signOut({ revoke: false })
    expect(reload()).not.toContain(LEFT_UNSURE_NOTE)
  })
})
