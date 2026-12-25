// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Route, Routes } from 'react-router-dom'

import { sessionStore } from '@web/core/session/session'
import { click, data, fakeServer, fill, mount, refusal, shown, submit, unmount, until } from '@web/testing/test/screen'
import { INVITE_DIALOG_TITLE, MEMBERS_ADMIN_ONLY, REMOVED_TITLE } from '@web/features/company'
import RequireAuth from '@web/shell/require-auth'
import MembersPage from './members-page'
import PostingsPage from './postings-page'

const signIn = (companyRole: 'ADMIN' | 'MEMBER') =>
  sessionStore.save({ accessToken: 'at', refreshToken: 'rt', expiresIn: 900, user: { id: 'u-jiho', displayName: '한지호', locale: 'ko', accountType: 'EMPLOYER', companyId: 'co-1', companyRole } })

const company = (role: 'ADMIN' | 'MEMBER') => data({ id: 'co-1', bNo: '2148703921', name: '모아페이', plan: 'ULTRA', verifiedAt: '2026-09-01T00:00:00.000Z', role, seats: { used: 1, limit: 5 } })

describe('a company member whose rights change', () => {
  afterEach(() => {
    unmount()
    sessionStore.clear()
    vi.unstubAllGlobals()
  })

  it('leaves the company screens and says why after removal', async () => {
    signIn('MEMBER')
    fakeServer({})
    await mount(
      <Routes>
        <Route element={<RequireAuth />}>
          <Route path="/employer/postings" element={<PostingsPage />} />
        </Route>
      </Routes>,
      '/employer/postings',
    )

    await until(() => expect(shown()).toContain(REMOVED_TITLE))
    expect(sessionStore.load()?.user.companyId).toBeNull()
  })

  it('does the same when the removal shows up on a save', async () => {
    signIn('ADMIN')
    const routes = {
      'GET companies/me': company('ADMIN'),
      'GET companies/me/members': data([]),
      'GET companies/me/invites': data([]),
      'POST companies/me/invites': refusal(404, 'NOT_FOUND'),
    }
    fakeServer(routes)
    await mount(
      <Routes>
        <Route element={<RequireAuth />}>
          <Route path="/employer/members" element={<MembersPage />} />
        </Route>
      </Routes>,
      '/employer/members',
    )
    await until(() => expect(shown()).toContain(INVITE_DIALOG_TITLE))
    await click(INVITE_DIALOG_TITLE)
    await fill(document.querySelector<HTMLInputElement>('input[type=email]')!, 'nuri@moapay.kr')
    routes['GET companies/me'] = refusal(404, 'NOT_FOUND')
    await submit()

    await until(() => expect(shown()).toContain(REMOVED_TITLE))
    expect(shown()).not.toContain('모아페이')
  })

  it('keeps the typed invite and says why when the role is gone', async () => {
    signIn('ADMIN')
    const routes = {
      'GET companies/me': company('ADMIN'),
      'GET companies/me/members': data([]),
      'GET companies/me/invites': data([]),
      'POST companies/me/invites': refusal(403, 'FORBIDDEN'),
    }
    fakeServer(routes)
    await mount(<MembersPage />, '/employer/members')
    await until(() => expect(shown()).toContain(INVITE_DIALOG_TITLE))
    await click(INVITE_DIALOG_TITLE)
    const email = document.querySelector<HTMLInputElement>('input[type=email]')!
    await fill(email, 'nuri@moapay.kr')
    routes['GET companies/me'] = company('MEMBER')
    await submit()

    await until(() => expect(shown()).toContain(MEMBERS_ADMIN_ONLY))
    expect(email.isConnected).toBe(true)
    expect(email.value).toBe('nuri@moapay.kr')
  })
})
