import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import NoticeBanner from './notice-banner'
import NoticeRow from './notice-row'

const query = vi.hoisted(() => ({ current: {} as Record<string, unknown> }))

vi.mock('../api/hooks', () => ({ useCurrentNotice: () => query.current }))

const notice = { key: 'terms-1.1', title: '약관과 개인정보 처리방침이 2027년 1월 5일에 바뀌어요', body: '', url: 'https://push.example/terms', effectiveOn: '2027-01-05' }

const render = (data: unknown) => {
  query.current = { data }
  return renderToStaticMarkup(
    <MemoryRouter>
      <NoticeBanner />
    </MemoryRouter>,
  )
}

describe('NoticeBanner', () => {
  it('shows the server title with a link to the terms and a close button', () => {
    const html = render(notice)
    expect(html).toContain('2027년 1월 5일에 바뀌어요')
    expect(html).toContain('href="/terms"')
    expect(html).toContain('변경 내용 보기')
    expect(html).toContain('aria-label="공지 닫기"')
  })

  it('renders nothing without a notice', () => {
    expect(render(null)).toBe('')
  })

  it('draws a NOTICE in the notification list', () => {
    const row = { id: 'n1', type: 'NOTICE' as const, title: notice.title, body: '', target: { kind: 'notice' as const, id: 'terms-1.1' }, readAt: null, createdAt: '2026-12-06T00:00:00Z' }
    expect(renderToStaticMarkup(<NoticeRow notice={row} onOpen={() => undefined} />)).toContain(notice.title)
  })
})
