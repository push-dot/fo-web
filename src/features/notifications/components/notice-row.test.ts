import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import NoticeRow from './notice-row'

const row = (readAt: string | null, stays: boolean) =>
  renderToStaticMarkup(createElement(NoticeRow, { notice: { id: 'n', type: 'NOTICE', title: '제목', body: '내용', createdAt: '2026-12-01T00:00:00Z', readAt } as Parameters<typeof NoticeRow>[0]['notice'], stays, onOpen: () => {} }))

it('is never a link, and says it has nothing left to do once read', () => {
  expect(row(null, true)).not.toMatch(/<a |aria-disabled/)
  expect(row('2026-12-02T00:00:00Z', true)).toContain('aria-disabled="true"')
  expect(row('2026-12-02T00:00:00Z', false)).not.toContain('aria-disabled')
})
