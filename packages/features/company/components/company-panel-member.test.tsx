// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'

import { sessionStore } from '@web/core/session/session'
import { data, fakeServer, mount, shown, unmount, until } from '@web/testing/test/screen'
import CompanyPanel from './company-panel'
import { COMPANY_LOGO, COMPANY_LOGO_ADMIN_ONLY } from '../constants'

describe('company info for a member', () => {
  afterEach(() => {
    unmount()
    sessionStore.clear()
    vi.unstubAllGlobals()
  })

  it('says why there is no logo button', async () => {
    sessionStore.save({ accessToken: 'at', refreshToken: 'rt', expiresIn: 900, user: { id: 'u-jiho', displayName: '한지호', locale: 'ko', accountType: 'EMPLOYER', companyId: 'co-1', companyRole: 'MEMBER' } })
    fakeServer({ 'GET companies/me': data({ id: 'co-1', bNo: '2148703921', name: '모아페이', plan: 'ULTRA', verifiedAt: '2026-09-01T00:00:00.000Z', role: 'MEMBER', seats: { used: 1, limit: 5 } }) })
    await mount(<CompanyPanel />, '/me')

    await until(() => expect(shown()).toContain(COMPANY_LOGO_ADMIN_ONLY))
    expect(shown()).not.toContain(COMPANY_LOGO)
  })
})
