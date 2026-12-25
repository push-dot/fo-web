// @vitest-environment happy-dom
import { Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { sessionStore } from '@web/core/session/session'
import { click, data, fakeServer, mount, refusal, shown, unmount, until } from '../../../../src/shared/test/screen'
import { INVITE_ACCEPT_FAILED, INVITE_ALREADY_MEMBER, INVITE_DELETING_WHY, INVITE_EMAIL_ACCEPT, INVITE_USED_WHY, INVITE_OTHER_TITLE, inviteWelcome } from './constants'
import InvitePage from './invite-page'

const user = { id: 'u-jiho', displayName: '한지호', locale: 'ko' as const, accountType: 'EMPLOYER' as const, companyId: null, companyRole: null }

const open = async (accept: Parameters<typeof fakeServer>[0][string]) => {
  sessionStore.save({ accessToken: 'at', refreshToken: 'rt', expiresIn: 900, user })
  const server = fakeServer({
    'GET companies/invites/tok': data({ email: 'jiho@moapay.kr', companyName: '모아페이', inviterName: '이민아', inviterRole: 'ADMIN', expiresAt: '2099-01-01T00:00:00.000Z' }),
    'POST companies/invites/tok/accept': accept,
    'GET auth/me': data({ ...user, email: 'jiho@moapay.kr', companyId: 'co-1', companyRole: 'MEMBER' }),
  })
  await mount(
    <Routes>
      <Route path="/invites/:token" element={<InvitePage />} />
    </Routes>,
    '/invites/tok',
  )
  await until(() => expect(shown()).toContain(INVITE_EMAIL_ACCEPT))
  return server
}

describe('accepting a company invite', () => {
  afterEach(() => {
    unmount()
    sessionStore.clear()
    vi.unstubAllGlobals()
  })

  it('joins with the token in the link and gives the session the company', async () => {
    const server = await open({ status: 204 })

    await click(INVITE_EMAIL_ACCEPT)

    await until(() => expect(shown()).toContain(inviteWelcome('모아페이')))
    expect(server.calls()).toContain('POST companies/invites/tok/accept')
    expect(sessionStore.load()?.user).toMatchObject({ companyId: 'co-1', companyRole: 'MEMBER' })
  })

  it('does not look joined when the server refuses', async () => {
    await open(refusal(500, 'INTERNAL'))

    await click(INVITE_EMAIL_ACCEPT)

    await until(() => expect(shown()).toContain(INVITE_ACCEPT_FAILED))
    expect(shown()).not.toContain(inviteWelcome('모아페이'))
    expect(sessionStore.load()?.user.companyId).toBeNull()
  })

  it('says why an account that already has a company cannot join', async () => {
    await open(refusal(409, 'CONFLICT', { reason: 'ALREADY_MEMBER' }))

    await click(INVITE_EMAIL_ACCEPT)

    await until(() => expect(shown()).toContain(INVITE_ALREADY_MEMBER))
  })

  it('says an invite was already used, not that it was cancelled', async () => {
    await open(refusal(409, 'CONFLICT', { reason: 'ACCEPTED' }))

    await click(INVITE_EMAIL_ACCEPT)

    await until(() => expect(shown()).toContain(INVITE_USED_WHY))
  })

  it('says the company is being deleted', async () => {
    await open(refusal(409, 'CONFLICT', { reason: 'COMPANY_DELETING' }))

    await click(INVITE_EMAIL_ACCEPT)

    await until(() => expect(shown()).toContain(INVITE_DELETING_WHY))
  })

  it('says it is another account when the invite went to a different email', async () => {
    await open(refusal(403, 'FORBIDDEN', { reason: 'EMAIL_MISMATCH' }))

    await click(INVITE_EMAIL_ACCEPT)

    await until(() => expect(shown()).toContain(INVITE_OTHER_TITLE))
    expect(sessionStore.load()?.user.companyId).toBeNull()
  })
})
