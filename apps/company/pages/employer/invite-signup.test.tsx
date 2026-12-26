// @vitest-environment happy-dom
import { act } from 'react'
import { Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { PASSWORD_LENGTH_COPY } from '@web/auth'
import { peekReturnTo } from '@web/core/session/return-path'
import { sessionStore } from '@web/core/session/session'
import { currentPath, data, fakeServer, fill, mount, refusal, shown, submit, unmount, until } from '@web/testing/test/screen'
import { INVITE_JOIN, INVITE_JOIN_DEAD, INVITE_JOIN_FAILED, INVITE_JOIN_LIMIT, INVITE_JOIN_NAME, INVITE_JOIN_PERSONAL, INVITE_JOIN_TAKEN, INVITE_JOIN_TAKEN_LOGIN, INVITE_USED_WHY } from './constants'
import InvitePage from './invite-page'

const preview = data({ email: 'jiho@moapay.kr', companyName: '모아페이', inviterName: '이민아', inviterRole: 'ADMIN', expiresAt: '2099-01-01T00:00:00.000Z' })
const session = { accessToken: 'at', refreshToken: 'rt', expiresIn: 900, user: { id: 'u1', displayName: '한지호', locale: 'ko', accountType: 'EMPLOYER', companyId: 'co-1', companyRole: 'MEMBER' } }
const JOIN = 'POST auth/email/signup/invite'

const input = (selector: string) => document.querySelector<HTMLInputElement>(selector)!
const nameInput = () => input('input[autocomplete="name"]')

const open = async (answer: Parameters<typeof fakeServer>[0][string], routes: Parameters<typeof fakeServer>[0] = {}) => {
  const table = { 'GET companies/invites/tok': preview, [JOIN]: answer, ...routes }
  const server = fakeServer(table)
  await mount(
    <Routes>
      <Route path="/invites/:token" element={<InvitePage />} />
      <Route path="*" element={null} />
    </Routes>,
    '/invites/tok',
  )
  await until(() => expect(shown()).toContain(INVITE_JOIN))
  return { server, table }
}

const enter = async (password = 'abcd1234') => {
  await fill(nameInput(), '한지호')
  await fill(input('input[autocomplete="new-password"]'), password)
  await act(async () => input('input[type="checkbox"]').click())
  await submit()
}
describe('signing up through an invitation', () => {
  afterEach(() => {
    unmount()
    sessionStore.clear()
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('sends the entry, signs in and goes to the first page', async () => {
    const { server } = await open(data(session))

    await enter()

    await until(() => expect(currentPath()).toBe('/'))
    expect(server.body(JOIN)).toMatchObject({ token: 'tok', displayName: '한지호', password: 'abcd1234', agreeTerms: true })
    expect((server.body(JOIN) as { termsVersion: string }).termsVersion).toBeTruthy()
    expect(sessionStore.load()?.user.companyId).toBe('co-1')
    expect(JSON.stringify({ ...sessionStorage, ...localStorage })).not.toContain('abcd1234')
  })

  it('sends nothing for a short password', async () => {
    const { server } = await open(data(session))

    await enter('ab1')

    expect(shown()).toContain(PASSWORD_LENGTH_COPY)
    expect(server.calls()).not.toContain(JOIN)
  })

  it.each([
    ['a refused name', refusal(400, 'VALIDATION_ERROR', { field: 'displayName' }), INVITE_JOIN_NAME],
    ['a refused password', refusal(400, 'VALIDATION_ERROR', { field: 'password' }), PASSWORD_LENGTH_COPY],
    ['a common password', { status: 400, body: { error: { code: 'PASSWORD_COMMON', message: 'x', userMessage: '많이 쓰는 비밀번호예요. 다른 비밀번호를 입력해 주세요.', details: { field: 'password' } } } }, '많이 쓰는 비밀번호예요. 다른 비밀번호를 입력해 주세요.'],
    ['the mail address as password', { status: 400, body: { error: { code: 'PASSWORD_IS_EMAIL', message: 'x', userMessage: '메일 주소와 다른 비밀번호를 입력해 주세요.', details: { field: 'password' } } } }, '메일 주소와 다른 비밀번호를 입력해 주세요.'],
    ['a personal address', refusal(409, 'EMAIL_TAKEN', { accountType: 'PERSONAL' }), INVITE_JOIN_PERSONAL],
    ['too many tries', refusal(429, 'RATE_LIMITED'), INVITE_JOIN_LIMIT],
    ['a server fault', refusal(500, 'INTERNAL'), INVITE_JOIN_FAILED],
    ['an unnamed 404', refusal(404, 'NOT_FOUND'), INVITE_JOIN_DEAD],
  ])('says what is wrong after %s and keeps the name', async (_case, answer, sentence) => {
    await open(answer)

    await enter()

    await until(() => expect(shown()).toContain(sentence))
    expect(nameInput().value).toBe('한지호')
    expect(sessionStore.load()).toBeNull()
  })

  it('sends a company address to sign-in and back to the invitation', async () => {
    await open(refusal(409, 'EMAIL_TAKEN', { accountType: 'EMPLOYER' }))
    await enter()
    await until(() => expect(shown()).toContain(INVITE_JOIN_TAKEN))

    const link = [...document.querySelectorAll('a')].find((a) => a.textContent === INVITE_JOIN_TAKEN_LOGIN)!
    await act(async () => link.click())

    expect(currentPath()).toBe('/login?accountType=EMPLOYER')
    expect(peekReturnTo()).toBe('/invites/tok')
  })

  it('reads the invitation again after a 404 and shows why it cannot be used', async () => {
    const { table } = await open(refusal(404, 'NOT_FOUND'))
    table['GET companies/invites/tok'] = refusal(404, 'NOT_FOUND', { reason: 'ACCEPTED' })

    await enter()

    await until(() => expect(shown()).toContain(INVITE_USED_WHY))
    expect(document.querySelector('a[href="/login?accountType=EMPLOYER"]')).not.toBeNull()
  })

  it('keeps the key when the answer is lost or the first request still runs', async () => {
    const keys: (string | null)[] = []
    await open(data(session))
    const answers = [500, 409, 200]
    const pass = fetch
    vi.stubGlobal('fetch', async (req: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(req, init)
      if (!request.url.endsWith('signup/invite')) return pass(request)
      keys.push(request.headers.get('Idempotency-Key'))
      const status = answers.shift()!
      return Response.json(status === 200 ? { data: session } : { error: { code: status === 409 ? 'IDEMPOTENCY_CONFLICT' : 'INTERNAL', message: 'x' } }, { status })
    })

    await enter()
    await until(() => expect(shown()).toContain(INVITE_JOIN_FAILED))
    await submit()
    await vi.waitFor(() => expect(keys).toHaveLength(3), { timeout: 4000 })

    expect(new Set(keys).size).toBe(1)
    await until(() => expect(currentPath()).toBe('/'))
  })
})
