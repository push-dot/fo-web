import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import SignupPage from './signup-page'

const employerForm = () =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={['/signup?accountType=EMPLOYER']}>
      <SignupPage />
    </MemoryRouter>,
  )

describe('employer sign-up consent', () => {
  it('links the terms and the privacy policy in a new tab, so the filled form stays', () => {
    const html = employerForm()
    expect(html).toMatch(/<a[^>]*href="\/terms"[^>]*target="_blank"/)
    expect(html).toMatch(/<a[^>]*href="\/privacy-consent"[^>]*target="_blank"/)
    expect(html).toContain('개인정보 수집·이용 보기')
    expect(html).toMatch(/<a[^>]*href="\/privacy"[^>]*target="_blank"/)
  })

  it('has no placeholder copy left', () => {
    expect(employerForm()).not.toContain('[자리 표시]')
  })

  it('asks for consent to collection and use, which is what the checkbox records', () => {
    const html = employerForm()
    expect(html).toContain('만 14세 이상이며 이용약관과 개인정보 수집·이용에 동의해요')
    expect(html).not.toContain('개인정보 처리방침에 동의해요')
  })
})

describe('employer sign-up has no password', () => {
  it('leaves the password to the last step and asks for a mail code first', () => {
    const html = employerForm()
    expect(html).not.toContain('type="password"')
    expect(html).toContain('메일 인증, 사업자 확인, 대표자 휴대폰 인증을 마치면 비밀번호를 정해요.')
    expect(html).toContain('인증 코드 받기')
  })
})

const signup = (entry: string | { pathname: string; search?: string; state?: unknown }) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[entry]}>
      <SignupPage />
    </MemoryRouter>,
  )

describe('sign-up entry', () => {
  it('asks personal or employer first and shows the personal options', () => {
    const html = signup('/signup')
    expect(html).toContain('aria-label="계정 유형"')
    expect(html).toMatch(/aria-pressed="true"[^>]*>개인/)
    expect(html).toContain('Google로 시작하기')
    expect(html).toContain('휴대폰 번호로 시작하기')
    expect(html).not.toContain('휴대폰 번호를 입력해 주세요')
    expect(html).toMatch(/<a[^>]*href="\/login"/)
  })

  it('opens the employer side for accountType=EMPLOYER', () => {
    const html = signup('/signup?accountType=EMPLOYER&email=a%40b.co')
    expect(html).toMatch(/aria-pressed="true"[^>]*>기업/)
    expect(html).toContain('기업 계정 만들기')
    expect(html).toContain('value="a@b.co"')
  })

  it('goes straight to the phone number with a pending social login', () => {
    const html = signup({ pathname: '/signup', state: { pendingToken: 'token' } })
    expect(html).toContain('휴대폰 번호를 입력해 주세요')
    expect(html).not.toContain('aria-label="계정 유형"')
  })
})
