// @vitest-environment happy-dom
import { useNavigate } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'

import { keepSignup } from '../../features/auth'
import { click, data, fakeServer, fill, mount, shown, submit, unmount, until } from '../../shared/test/screen'
import { SIGNUP_BUSINESS_TITLE, SIGNUP_EMPLOYER_TITLE } from './constants'
import SignupPage from './signup-page'

afterEach(() => {
  unmount()
  sessionStorage.clear()
  vi.unstubAllGlobals()
})

const Back = () => {
  const navigate = useNavigate()
  return (
    <button type="button" aria-label="back" onClick={() => navigate(-1)}>
      ←
    </button>
  )
}
const inputs = () => [...document.querySelectorAll('input')]

it('steps back inside the sign-up with what was typed and sends nothing', async () => {
  const server = fakeServer({
    'GET legal': data(null),
    'POST auth/email/signup': data({ cooldownSeconds: 30, expiresAt: '2099-01-01T00:00:00.000Z' }),
    'POST auth/email/signup/code': data({ token: 't' }),
    'POST auth/email/signup/business': data({ bNo: '1234567890', name: '상사', legalName: null }),
  })
  keepSignup(null)
  await mount(
    <>
      <SignupPage />
      <Back />
    </>,
    '/signup?accountType=EMPLOYER',
  )
  await fill(inputs()[0]!, '검사')
  await fill(document.querySelector<HTMLInputElement>('input[type=email]')!, 'a@moapay.kr')
  document.querySelector<HTMLInputElement>('input[type=checkbox]')!.click()
  await submit()
  await fill(inputs()[0]!, '123456')
  await submit()
  await until(() => expect(shown()).toContain(SIGNUP_BUSINESS_TITLE))
  const typed = ['상사', '1234567890', '대표', '20200101']
  for (const [at, value] of typed.entries()) await fill(inputs()[at]!, value)
  await submit()
  await until(() => expect(inputs()[0]?.type).toBe('tel'))
  await fill(inputs()[0]!, '01012345678')
  const sent = () => server.calls().filter((call) => call.startsWith('POST')).length
  const before = sent()

  await click('back')
  await until(() => expect(shown()).toContain(SIGNUP_BUSINESS_TITLE))
  expect(inputs().map((input) => input.value.replace(/\D/g, '') || input.value)).toEqual(typed)

  await click('back')
  await until(() => expect(shown()).toContain(SIGNUP_EMPLOYER_TITLE))
  expect(inputs()[0]?.value).toBe('검사')
  expect(document.querySelector<HTMLInputElement>('input[type=email]')?.value).toBe('a@moapay.kr')
  expect(sent()).toBe(before)
})
