// @vitest-environment happy-dom
import { Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import CallbackPage from '@web/pages/login/callback-page'
import { RETURN_TO_KEY } from '@web/core/session/constants'
import { savePkceVerifier } from '@web/core/session/pkce'
import { takeReturnTo } from '@web/core/session/return-path'
import { sessionStore } from '@web/core/session/session'
import { currentPath, data, fakeServer, mount, unmount, until } from '@web/testing/test/screen'
import RequireAuth from './require-auth'

const signIn = async () => {
  fakeServer({
    'POST auth/exchange': data({
      accessToken: 'at',
      refreshToken: 'rt',
      expiresIn: 900,
      user: { id: 'u1', displayName: '김서준', locale: 'ko', accountType: 'PERSONAL', companyId: null, companyRole: null },
    }),
    'GET me/consents': data({ terms: { termsValid: true } }),
  })
  savePkceVerifier('verifier-1')
  await mount(
    <Routes>
      <Route path="/auth/callback" element={<CallbackPage />} />
      <Route path="*" element={null} />
    </Routes>,
    '/auth/callback?code=code-1',
  )
  await until(() => expect(currentPath()).not.toContain('/auth/callback'))
}

describe('return after sign-in', () => {
  afterEach(() => {
    unmount()
    sessionStore.clear()
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('brings a guest back to the private page they asked for', async () => {
    await mount(
      <Routes>
        <Route element={<RequireAuth />}>
          <Route path="/my" element={null} />
        </Route>
        <Route path="/login" element={null} />
      </Routes>,
      '/my?x=1',
    )
    expect(currentPath()).toBe('/login')

    await signIn()

    expect(currentPath()).toBe('/my?x=1')
  })

  it.each(['//evil.example', 'https://evil.example', '/\\evil.example'])('lands on home when %s was put in storage', async (address) => {
    sessionStorage.setItem(RETURN_TO_KEY, address)
    expect(takeReturnTo()).toBe('/')

    sessionStorage.setItem(RETURN_TO_KEY, address)
    await signIn()

    expect(currentPath()).toBe('/')
  })
})
