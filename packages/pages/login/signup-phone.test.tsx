// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'

import { keepSignup } from '@web/auth'
import { data, fakeServer, fill, mount, refusal, shown, submit, unmount, until } from '@web/testing/test/screen'
import SignupPage from './signup-page'

afterEach(() => {
  unmount()
  sessionStorage.clear()
  vi.unstubAllGlobals()
})

const atPhone = async () => {
  keepSignup({ step: 'phone', displayName: '검사', email: 'a@moapay.kr', token: 't', expiresAt: '2099-01-01T00:00:00.000Z', resendAt: 0 })
  await mount(<SignupPage />, '/signup?accountType=EMPLOYER')
  await fill(document.querySelector<HTMLInputElement>('input[type=tel]')!, '01000001234')
}

it('takes the code already texted when the number is still inside its wait', async () => {
  fakeServer({ 'GET legal': data(null), 'POST auth/email/signup/phone/send': refusal(429, 'RATE_LIMITED', { retryAfterSec: 150 }) })
  await atPhone()
  await submit()
  await until(() => expect(shown()).toContain('인증번호를 입력해 주세요'))
  expect(shown()).toContain('2:30 후에 다시 받을 수 있어요')
})

it('stays on the number when the day’s texts are used up', async () => {
  fakeServer({ 'GET legal': data(null), 'POST auth/email/signup/phone/send': refusal(429, 'RATE_LIMITED', { retryAfterSec: 40_000 }) })
  await atPhone()
  await submit()
  await until(() => expect(shown()).toContain('잠시 후에 다시 받을 수 있어요.'))
})

it('does not blame the text service when no answer arrives', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')))
  await atPhone()
  await submit()
  await until(() => expect(shown()).toContain('연결이 끊겨서 인증번호가 갔는지 확인하지 못했어요. 다시 눌러 주세요.'))
})
