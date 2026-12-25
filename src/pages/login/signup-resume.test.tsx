// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'

import { keepSignup } from '../../features/auth'
import { data, fakeServer, fill, mount, shown, submit, unmount, until } from '../../shared/test/screen'
import { SIGNUP_BUSINESS_TITLE } from './constants'
import SignupPage from './signup-page'

afterEach(() => {
  unmount()
  sessionStorage.clear()
  vi.unstubAllGlobals()
})

const open = () => mount(<SignupPage />, '/signup?accountType=EMPLOYER')

it('keeps the checked mail through a reload and puts the cursor in the business form', async () => {
  keepSignup({ step: 'mail', displayName: '검사', email: 'a@moapay.kr', expiresAt: '2099-01-01T00:00:00.000Z', resendAt: 0 })
  fakeServer({ 'GET legal': data(null), 'POST auth/email/signup/code': data({ token: 't' }) })
  await open()
  await fill(document.querySelector('input')!, '123456')
  await submit()
  await until(() => expect(shown()).toContain(SIGNUP_BUSINESS_TITLE))

  unmount()
  await open()

  await until(() => expect(shown()).toContain(SIGNUP_BUSINESS_TITLE))
  expect(document.activeElement).toBe(document.querySelector('input'))
})
