// @vitest-environment happy-dom
import { act } from 'react'
import { Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { savePkceVerifier } from '@web/core/session/pkce'
import { sessionStore } from '@web/core/session/session'
import CallbackPage from '@web/pages/login/callback-page'
import { click, data, fakeServer, mount, shown, unmount, until } from '@web/testing/test/screen'
import { CONSENT_SUBMIT, CONSENT_TITLE } from '@web/auth'
import RestoredNoticeHost from './restored-notice-host'
import { RESTORED_NOTE } from './shell-texts'

const session = (accountType: 'PERSONAL' | 'EMPLOYER') => ({
  accessToken: 'at',
  refreshToken: 'rt',
  expiresIn: 900,
  user: { id: 'u1', displayName: '김서준', locale: 'ko', accountType, companyId: null, companyRole: null },
})

const signIn = async (answer: object, termsValid = true) => {
  fakeServer({
    'POST auth/exchange': data(answer),
    'GET me/consents': data({ terms: { termsValid } }),
    'PUT me/consents/terms': data({}),
  })
  savePkceVerifier('verifier-1')
  await mount(
    <>
      <Routes>
        <Route path="/auth/callback" element={<CallbackPage />} />
        <Route path="*" element={null} />
      </Routes>
      <RestoredNoticeHost />
    </>,
    '/auth/callback?code=code-1',
  )
}

describe('the notice after a sign-in that cancelled a deletion', () => {
  afterEach(() => {
    unmount()
    sessionStore.clear()
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it.each(['PERSONAL', 'EMPLOYER'] as const)('is said once, after the terms page (%s)', async (accountType) => {
    await signIn({ ...session(accountType), restored: true }, false)
    await until(() => expect(shown()).toContain(CONSENT_TITLE))
    expect(shown()).not.toContain(RESTORED_NOTE)

    await act(async () => document.querySelector<HTMLInputElement>('input[type="checkbox"]')?.click())
    await click(CONSENT_SUBMIT)

    await until(() => expect(shown()).toContain(RESTORED_NOTE))
    expect(JSON.stringify(sessionStore.load())).not.toContain('restored')
    expect(sessionStore.cameBack()).toBe(false)
  })

  it.each([{ restored: false }, {}])('is not said for %o', async (field) => {
    await signIn({ ...session('PERSONAL'), ...field })
    await until(() => expect(sessionStore.load()).not.toBeNull())
    expect(shown()).not.toContain(RESTORED_NOTE)
  })
})
