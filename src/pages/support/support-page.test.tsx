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
  it('shows service names, the mailto contact and each group with its questions in order', () => {
    expect(markup).toContain('Push Bot')
    expect(markup).toContain('href="mailto:support@push.devcyjoon.tech"')
    const headings = [...markup.matchAll(/<h([1-6])[^>]*>([^<]*)</g)].map(([, level, text]) => `${level} ${text}`)
    const shown = SUPPORT.faqGroups.flatMap((group) => [`2 ${group.heading}`, ...group.items.map((item) => `3 ${item.question}`)])
    expect(headings.join('\n')).toContain(shown.join('\n'))
    expect(SUPPORT.faqGroups).toHaveLength(5)
    expect(SUPPORT.faqGroups.flatMap<{ question: string }>((group) => group.items)).toHaveLength(14)
  })

  it('has one h1 and skips no heading level', () => {
    const levels = [...markup.matchAll(/<h([1-6])/g)].map(([, level]) => Number(level))
    expect(levels.filter((level) => level === 1)).toHaveLength(1)
    expect(levels[0]).toBe(1)
    levels.slice(1).forEach((level, index) => expect(level - levels[index]!).toBeLessThanOrEqual(1))
  })

  it('states what holds for both app and web users', () => {
    for (const fact of [
      '약 3분 뒤에 인증번호를 다시 받을 수 있어요',
      '처음 200명까지',
      '끄면 대화 기억은 바로 지워져요',
      '결제한 날부터 7일 안에는 쓰지 않은 만큼 돌려받을 수 있어요',
      '웹사이트는 ‘설정’ › ‘회원 탈퇴’',
      '남은 양은 앱의 ‘사용량’에서',
      '앱의 ‘마이’ › ‘앱 연결’',
      '앱의 ‘마이’ › ‘알림 설정’',
      '앱의 ‘메모리’는',
      '기억은 앱에서',
      '결제 기록은 법에 따라 거래한 날부터 5년 동안 따로 보관해요',
    ])
      expect(markup).toContain(fact)
    expect(markup).not.toContain('1분이 지나도')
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
