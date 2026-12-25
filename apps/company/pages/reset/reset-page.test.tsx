// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'

import { data, fakeServer, fill, mount, refusal, shown, submit, unmount, until } from '@web/testing/test/screen'
import { PASSWORD_CHANGED_COPY, RESET_EXPIRED_TITLE, RESET_INVALID_TITLE } from '@web/pages/login/constants'
import ResetPage from './reset-page'

const open = async (confirm: Parameters<typeof fakeServer>[0][string]) => {
  const server = fakeServer({
    'GET auth/email/password-reset/tok': data({ email: 'kim@moapay.kr' }),
    'POST auth/email/password-reset/confirm': confirm,
  })
  await mount(<ResetPage />, '/reset-password?token=tok')
  await until(() => expect(shown()).toContain('kim@moapay.kr'))
  return server
}

const type = async (password: string, again: string) => {
  const [first, second] = document.querySelectorAll<HTMLInputElement>('input')
  await fill(first!, password)
  await fill(second!, again)
  await submit()
}

describe('setting a new password', () => {
  afterEach(() => {
    unmount()
    vi.unstubAllGlobals()
  })

  it('sends the link token with the new password and says it changed', async () => {
    const server = await open({ status: 204 })

    await type('new-pass-1234', 'new-pass-1234')

    await until(() => expect(shown()).toContain(PASSWORD_CHANGED_COPY))
    expect(server.body('POST auth/email/password-reset/confirm')).toEqual({ token: 'tok', password: 'new-pass-1234' })
  })

  it('says the password was not saved, not that sign-in failed, and keeps what was typed', async () => {
    await open({ status: 500 })

    await type('new-pass-1234', 'new-pass-1234')

    await until(() => expect(shown()).toContain('비밀번호를 저장하지 못했어요'))
    expect(document.querySelectorAll('input')[0]!.value).toBe('new-pass-1234')
  })

  it('sends nothing when the two passwords differ', async () => {
    const server = await open({ status: 204 })

    await type('new-pass-1234', 'new-pass-9999')

    expect(server.calls()).not.toContain('POST auth/email/password-reset/confirm')
  })

  it.each([
    ['TOKEN_EXPIRED', RESET_EXPIRED_TITLE],
    ['UNAUTHENTICATED', RESET_INVALID_TITLE],
  ])('shows the matching screen for %s', async (code, title) => {
    await open(refusal(401, code))

    await type('new-pass-1234', 'new-pass-1234')

    await until(() => expect(shown()).toContain(title))
    expect(shown()).not.toContain(PASSWORD_CHANGED_COPY)
  })
})
