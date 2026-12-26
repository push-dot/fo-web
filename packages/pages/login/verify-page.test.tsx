// @vitest-environment happy-dom
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { fakeServer, fill, mount, submit, unmount, until } from '@web/testing/test/screen'
import VerifyPage from './verify-page'
import { PASSWORD_LENGTH_COPY, VerifyExpired } from '@web/auth'

describe('expired verification', () => {
  it('sends the person back to the signup with the email to get a new code', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <VerifyExpired email="kim@push.app" />
      </MemoryRouter>,
    )
    expect(html).toContain('가입 시간이 지났어요')
    expect(html).toMatch(/<a[^>]*class="auth-btn pri"[^>]*href="\/signup\?accountType=EMPLOYER&amp;email=kim%40push.app"[^>]*>인증 코드 받기<\/a>/)
    expect(html).toContain('kim@push.app')
    expect(html).not.toContain('<button')
  })
})

describe('a refused new password', () => {
  afterEach(() => {
    unmount()
    vi.unstubAllGlobals()
  })

  it.each([
    ['PASSWORD_COMMON', '많이 쓰는 비밀번호예요. 다른 비밀번호를 입력해 주세요.', '많이 쓰는 비밀번호예요. 다른 비밀번호를 입력해 주세요.'],
    ['PASSWORD_IS_EMAIL', '메일 주소와 다른 비밀번호를 입력해 주세요.', '메일 주소와 다른 비밀번호를 입력해 주세요.'],
    ['VALIDATION_ERROR', '입력값을 확인해 주세요.', PASSWORD_LENGTH_COPY],
  ])('shows %s under the password and stays on the page with the entry', async (code, userMessage, sentence) => {
    const server = fakeServer({
      'POST auth/email/verify': { status: 400, body: { error: { code, message: code, userMessage, details: { field: 'password' } } } },
    })
    await mount(<VerifyPage />, '/auth/verify?token=abc')
    const [password, confirm] = document.querySelectorAll<HTMLInputElement>('input')
    await fill(password!, 'new-pass-1234')
    await fill(confirm!, 'new-pass-1234')

    await submit()

    await until(() => expect(document.querySelector('.auth-control.err + .auth-error')?.textContent).toBe(sentence))
    expect([password!.value, confirm!.value]).toEqual(['new-pass-1234', 'new-pass-1234'])
    await submit()
    expect(server.calls()).toHaveLength(2)
  })
})

describe('verify page', () => {
  const at = (path: string) =>
    renderToStaticMarkup(
      <MemoryRouter initialEntries={[path]}>
        <VerifyPage />
      </MemoryRouter>,
    )

  it('asks the person with the link for the password and does not create the account on load', () => {
    const html = at('/auth/verify?token=abc')
    expect(html).toContain('비밀번호를 정해 주세요')
    expect(html).toContain('비밀번호 확인')
    expect(html.match(/type="password"/g)).toHaveLength(2)
    expect(html).toContain('기업 계정 만들기')
  })

  it('takes the signup token from the router state, so it never sits in the address bar', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={[{ pathname: '/auth/verify', state: { token: 'ticket' } }]}>
        <VerifyPage />
      </MemoryRouter>,
    )
    expect(html).toContain('비밀번호를 정해 주세요')
  })

  it('says the link is unusable when there is no token', () => {
    const html = at('/auth/verify')
    expect(html).toContain('링크를 열 수 없어요')
    expect(html).toContain('로그인하기')
    expect(html).toContain('처음부터 가입하기')
    expect(html).not.toContain('type="password"')
  })
})
