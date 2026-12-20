import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { LEGAL_OPERATOR, businessLines } from '@push/shared'
import { describe, expect, it } from 'vitest'
import { SUPPORT } from './constants'
import SupportPage from './support-page'

const markup = renderToStaticMarkup(
  <MemoryRouter>
    <SupportPage />
  </MemoryRouter>,
)

describe('SupportPage', () => {
  it('shows service names, mailto contact and every FAQ', () => {
    expect(markup).toContain('Push Bot')
    expect(markup).toContain('href="mailto:support@push.devcyjoon.tech"')
    for (const { question } of SUPPORT.faq.items) expect(markup).toContain(question)
    expect(SUPPORT.faq.items).toHaveLength(4)
  })

  it('states the owner decisions without promising a reply deadline', () => {
    expect(markup).toContain('확인한 뒤 메일로 답변드려요')
    expect(markup).not.toMatch(/영업일|일 안에 답/)
    for (const fact of ['선착순 200명', '2명까지 초대', '휴대폰 인증을 마친', '유료 구독 중이면 초대 없이', '운영자가 정한 시점']) expect(markup).toContain(fact)
    expect(markup).toContain('Apple에 환불을 요청할 수 있어요')
  })

  it('links to the terms and the privacy policy', () => {
    expect(markup).toContain('href="/terms"')
    expect(markup).toContain('href="/privacy"')
  })

  it('takes operator facts from the shared value', () => {
    for (const line of businessLines(LEGAL_OPERATOR)) expect(markup).toContain(line)
    expect(LEGAL_OPERATOR.contactEmail).toBe('support@push.devcyjoon.tech')
  })
})
