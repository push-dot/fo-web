// @vitest-environment happy-dom
import { act } from 'react'
import { Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { savePkceVerifier } from '../../shared/auth/pkce'
import { saveReturnTo } from '../../shared/auth/return-path'
import { sessionStore } from '../../shared/auth/session'
import { click, currentPath, data, fakeServer, mount, shown, unmount, until } from '../../shared/test/screen'
import { CONSENT_SUBMIT, CONSENT_TITLE } from '../../features/auth'
import CallbackPage from './callback-page'

const session = {
  accessToken: 'at',
  refreshToken: 'rt',
  expiresIn: 900,
  user: { id: 'u1', displayName: '김서준', locale: 'ko', accountType: 'PERSONAL', companyId: null, companyRole: null },
}

const signIn = async (termsValid: boolean) => {
  const server = fakeServer({
    'POST auth/exchange': data(session),
    'GET me/consents': data({ terms: { termsValid } }),
    'PUT me/consents/terms': data({}),
  })
  savePkceVerifier('verifier-1')
  saveReturnTo('/my?tab=docs')
  await mount(
    <Routes>
      <Route path="/auth/callback" element={<CallbackPage />} />
      <Route path="*" element={null} />
    </Routes>,
    '/auth/callback?code=code-1',
  )
  return server
}

describe('a successful social sign-in', () => {
  afterEach(() => {
    unmount()
    sessionStore.clear()
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('sends the code with the stored verifier and returns to the page the user came from', async () => {
    const server = await signIn(true)

    await until(() => expect(currentPath()).toBe('/my?tab=docs'))
    expect(server.body('POST auth/exchange')).toEqual({ code: 'code-1', codeVerifier: 'verifier-1' })
    expect(sessionStore.load()?.accessToken).toBe('at')
  })

  it('asks for the terms first and keeps the user signed out until they agree', async () => {
    const server = await signIn(false)

    await until(() => expect(shown()).toContain(CONSENT_TITLE))
    expect(sessionStore.load()).toBeNull()

    await act(async () => document.querySelector<HTMLInputElement>('input[type="checkbox"]')?.click())
    await click(CONSENT_SUBMIT)

    await until(() => expect(server.body('PUT me/consents/terms')).toMatchObject({ age14: true, serviceTerms: true, privacy: true }))
    await until(() => expect(currentPath()).toBe('/my?tab=docs'))
    expect(sessionStore.load()?.accessToken).toBe('at')
  })
})
