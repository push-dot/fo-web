// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { sessionStore } from '@web/core/session/session'
import { click, currentPath, fakeServer, mount, refusal, shown, unmount, until } from '@web/testing/test/screen'
import { ADMIN_TRANSFER, DELETE_FAILED, DELETE_NOT_BACK, DELETE_NOT_BACK_ADMIN, DELETE_RETENTION, REAUTH, WITHDRAW_CONFIRM } from '../constants'
import WithdrawDialog from './withdraw-dialog'

const session = {
  accessToken: 'at',
  refreshToken: 'rt',
  expiresIn: 900,
  user: { id: 'u1', displayName: '김서준', locale: 'ko' as const, accountType: 'PERSONAL' as const, companyId: null, companyRole: null },
}

const onClose = vi.fn()

const open = async (reply: Parameters<typeof fakeServer>[0][string], subscriptionNote = false) => {
  const server = fakeServer({ 'DELETE me': reply })
  await mount(<WithdrawDialog subscriptionNote={subscriptionNote} onClose={onClose} />, '/settings')
  return server
}

describe('withdraw dialog', () => {
  beforeEach(() => {
    onClose.mockClear()
    sessionStore.save(session)
  })

  afterEach(() => {
    unmount()
    sessionStore.clear()
    vi.unstubAllGlobals()
  })

  it('warns a subscriber, says what is kept and sends nothing on cancel', async () => {
    const server = await open({ status: 204 }, true)
    expect(shown()).toContain('App Store에서 직접 해지해 주세요')
    expect(shown()).not.toContain('Google Play')
    expect(shown()).toContain('결제 기록은 법에 따라 거래한 날부터 5년 동안 따로 보관해요')

    await click('취소')

    expect(onClose).toHaveBeenCalled()
    expect(server.calls()).toEqual([])
    expect(sessionStore.load()).not.toBeNull()
  })

  it.each([
    ['a person', 'PERSONAL', null, DELETE_NOT_BACK],
    ['a company member', 'EMPLOYER', 'MEMBER', DELETE_NOT_BACK],
    ['the company admin', 'EMPLOYER', 'ADMIN', DELETE_NOT_BACK_ADMIN],
  ] as const)('tells %s what has to be registered again', async (_, accountType, companyRole, sentence) => {
    sessionStore.save({ ...session, user: { ...session.user, accountType, companyRole } })

    await open({ status: 204 })

    expect(shown()).toContain(`${DELETE_RETENTION}${sentence}`)
  })

  it('deletes the account once, then signs out and goes home', async () => {
    const server = await open({ status: 204 })

    await click(WITHDRAW_CONFIRM)

    await until(() => expect(currentPath()).toBe('/'))
    expect(server.calls()).toEqual(['DELETE me'])
    expect(sessionStore.load()).toBeNull()
  })

  it.each([
    ['REAUTH_REQUIRED', REAUTH.title],
    ['ADMIN_TRANSFER_REQUIRED', ADMIN_TRANSFER.title],
    ['INTERNAL', DELETE_FAILED],
  ])('keeps the user signed in and explains %s', async (code, copy) => {
    await open(refusal(403, code))

    await click(WITHDRAW_CONFIRM)

    await until(() => expect(shown()).toContain(copy))
    expect(sessionStore.load()).not.toBeNull()
  })
})
