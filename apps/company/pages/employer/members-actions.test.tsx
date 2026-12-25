// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'

import { sessionStore } from '@web/core/session/session'
import { click, data, fakeServer, mount, shown, unmount, until } from '../../../../src/shared/test/screen'
import { INVITE_REVOKE, MEMBER_MORE, REMOVE_MEMBER, TRANSFER_ADMIN } from '../../../../src/features/company'
import { TRANSFER_CONFIRM } from './constants'
import MembersPage from './members-page'

const person = (userId: string, displayName: string, role: 'ADMIN' | 'MEMBER') => ({
  userId,
  displayName,
  email: `${userId}@moapay.kr`,
  role,
  joinedAt: '2026-09-01T00:00:00.000Z',
})

const open = async () => {
  sessionStore.save({
    accessToken: 'at',
    refreshToken: 'rt',
    expiresIn: 900,
    user: { id: 'u-admin', displayName: '이민아', locale: 'ko', accountType: 'EMPLOYER', companyId: 'co-1', companyRole: 'ADMIN' },
  })
  const server = fakeServer({
    'GET companies/me': data({ id: 'co-1', bNo: '2148703921', name: '모아페이', plan: 'ULTRA', verifiedAt: '2026-09-01T00:00:00.000Z', role: 'ADMIN', seats: { used: 2, limit: 5 } }),
    'GET companies/me/members': data([person('u-admin', '이민아', 'ADMIN'), person('u-jiho', '한지호', 'MEMBER')]),
    'GET companies/me/invites': data([{ id: 'inv-1', email: 'nuri@moapay.kr', invitedAt: '2026-11-03T00:00:00.000Z', expiresAt: '2099-01-01T00:00:00.000Z' }]),
    'DELETE companies/me/members/u-jiho': { status: 204 },
    'DELETE companies/me/invites/inv-1': { status: 204 },
    'PATCH companies/me/members/u-jiho': { status: 204 },
  })
  await mount(<MembersPage />, '/employer/members')
  await until(() => expect(shown()).toContain('한지호'))
  return server
}

const changes = (calls: string[]) => calls.filter((call) => !call.startsWith('GET '))

describe('members page actions', () => {
  afterEach(() => {
    unmount()
    sessionStore.clear()
    vi.unstubAllGlobals()
  })

  it('removes only the chosen member, after a confirmation', async () => {
    const server = await open()

    await click(REMOVE_MEMBER)
    expect(changes(server.calls())).toEqual([])
    await click(REMOVE_MEMBER)

    await until(() => expect(changes(server.calls())).toEqual(['DELETE companies/me/members/u-jiho']))
  })

  it('hands admin to the chosen member, after a confirmation', async () => {
    const server = await open()

    await click(TRANSFER_ADMIN)
    expect(changes(server.calls())).toEqual([])
    await click(TRANSFER_CONFIRM)

    await until(() => expect(changes(server.calls())).toEqual(['PATCH companies/me/members/u-jiho']))
    expect(server.body('PATCH companies/me/members/u-jiho')).toEqual({ role: 'ADMIN' })
  })

  it('cancels only the chosen invite, after a confirmation', async () => {
    const server = await open()

    await click(MEMBER_MORE)
    const item = [...document.querySelectorAll<HTMLElement>('[role="menuitem"], button')].find((node) => node.textContent?.trim() === INVITE_REVOKE)
    await click(item?.textContent?.trim() ?? INVITE_REVOKE)
    expect(changes(server.calls())).toEqual([])
    await click(INVITE_REVOKE)

    await until(() => expect(changes(server.calls())).toEqual(['DELETE companies/me/invites/inv-1']))
  })
})
