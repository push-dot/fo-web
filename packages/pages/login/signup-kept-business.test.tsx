// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'

import { keepSignup, readSignupKept } from '@web/auth'
import { data, fakeServer, fill, mount, shown, submit, unmount, until } from '@web/testing/test/screen'
import SignupPage from './signup-page'

afterEach(() => {
  unmount()
  sessionStorage.clear()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const HOUR = 3_600_000
const open = () => mount(<SignupPage />, '/signup?accountType=EMPLOYER')
const inputs = () => [...document.querySelectorAll<HTMLInputElement>('form input')]

it('keeps the step for as long as the token lives, counted from the mail code', async () => {
  fakeServer({ 'GET legal': data(null), 'POST auth/email/signup/code': data({ token: 't' }) })
  keepSignup({ step: 'mail', displayName: '검사', email: 'a@moapay.kr', expiresAt: '2099-01-01T00:00:00.000Z', resendAt: 0 })
  await open()
  await fill(document.querySelector<HTMLInputElement>('input[inputmode=numeric]')!, '123456')
  await submit()
  await until(() => expect(readSignupKept()?.step).toBe('business'))
  const left = Date.parse(readSignupKept()!.expiresAt) - Date.now()
  expect(left).toBeGreaterThan(23 * HOUR)
  expect(left).toBeLessThanOrEqual(24 * HOUR)
})

it('brings back the typed business fields after a reload, without a password', async () => {
  fakeServer({ 'GET legal': data(null) })
  const expiresAt = new Date(Date.now() + 20 * HOUR).toISOString()
  keepSignup({ step: 'business', displayName: '검사', email: 'a@moapay.kr', token: 't', expiresAt, resendAt: 0 })
  await open()
  const typed = ['모아페이', '1234567890', '정지원', '20200101']
  for (const [index, value] of typed.entries()) await fill(inputs()[index]!, value)
  unmount()
  await open()
  await until(() => expect(inputs().map((input) => input.value.replace(/\D/g, '') || input.value)).toEqual(typed))
  expect(readSignupKept()?.expiresAt).toBe(expiresAt)
  expect(shown()).not.toContain('비밀번호')
  expect(Object.values(sessionStorage).join('')).not.toContain('password')
})

it('drops what was kept once the token is past', async () => {
  keepSignup({ step: 'business', displayName: '검사', email: 'a@moapay.kr', token: 't', expiresAt: new Date(Date.now() - 1000).toISOString(), resendAt: 0 })
  expect(readSignupKept()).toBeNull()
  expect(sessionStorage.getItem('push-web-signup')).toBeNull()
})
