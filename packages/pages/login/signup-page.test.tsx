import { LEGAL_VERSION } from '@push/shared'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import SignupPage from './signup-page'

const render = (entry: string) =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[entry]}>
        <SignupPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )

const employerForm = () => render('/signup?accountType=EMPLOYER')

describe('employer sign-up consent', () => {
  it('links the terms and the privacy policy in a new tab, so the filled form stays', () => {
    const html = employerForm()
    expect(html).toMatch(new RegExp(`<a[^>]*href="\\/terms\\/${LEGAL_VERSION}"[^>]*target="_blank"`))
    expect(html).toMatch(new RegExp(`<a[^>]*href="\\/privacy-consent\\/${LEGAL_VERSION}"[^>]*target="_blank"`))
    expect(html).toContain('개인정보 수집·이용 보기')
    expect(html).toMatch(new RegExp(`<a[^>]*href="\\/privacy\\/${LEGAL_VERSION}"[^>]*target="_blank"`))
  })

  it('has no placeholder copy left', () => {
    expect(employerForm()).not.toContain('[자리 표시]')
  })

  it('asks for consent to collection and use, which is what the checkbox records', () => {
    const html = employerForm()
    expect(html).toContain('만 14세 이상이며 이용약관과 개인정보 수집·이용에 동의해요')
    expect(html).not.toContain('개인정보 처리방침에 동의해요')
  })

  it('reads the phone collection notice as part of the consent check', () => {
    const check = employerForm().match(/<label class="auth-check">[\s\S]*?<\/label>/)?.[0] ?? ''
    expect(check).toContain('만 14세 이상이며 이용약관과 개인정보 수집·이용에 동의해요')
    expect(check).toContain(
      '가입할 때 휴대폰 번호도 받아요. 가입하는 분을 확인하는 데 써요. 번호는 탈퇴를 신청하고 30일이 지나면 지우고, 가입을 마치지 않으면 2일 안에 지워요. 인증번호를 보낸 기록은 보낸 날부터 30일 뒤에 지워요.',
    )
  })
})

describe('employer sign-up has no password', () => {
  it('leaves the password to the last step and asks for a mail code first', () => {
    const html = employerForm()
    expect(html).not.toContain('type="password"')
    expect(html).toContain('메일 인증, 사업자 확인, 휴대폰 인증을 마치면 비밀번호를 정해요.')
    expect(html).toContain('인증 코드 받기')
  })
})

const signup = (entry: string) => render(entry)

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
})
