import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import JobsPage from './jobs-page'

const list = vi.hoisted(() => ({ current: {} as Record<string, unknown> }))

vi.mock('../../features/postings/api/hooks', () => ({
  usePostingPages: () => list.current,
  usePostingCount: () => ({}),
  usePostingLocations: () => ({}),
}))

vi.mock('../../features/postings/components/posting-card', () => ({
  default: ({ posting }: { posting: { id: string } }) => <article data-card={posting.id} />,
}))

const answered = (count: number, total = count) => ({
  ...list.current,
  isSuccess: true,
  data: { pages: [{ data: Array.from({ length: count }, (_, i) => ({ id: `p${i}` })), page: { total } }] },
})

const render = () =>
  renderToStaticMarkup(
    <MemoryRouter>
      <JobsPage />
    </MemoryRouter>,
  )

describe('JobsPage states', () => {
  beforeEach(() => {
    list.current = { isLoading: false, isError: false, isSuccess: false, data: undefined, hasNextPage: false }
  })

  it('lays every card straight into the grid so the page has its full height on the first render', () => {
    list.current = answered(36)
    const html = render()
    expect(html).toMatch(/class="job-list"><div class="job-grid"><article data-card="p0"/)
    expect(html.match(/data-card=/g)).toHaveLength(36)
  })

  it('shows an error with 다시 시도, not the empty state, when the list fails', () => {
    list.current = { ...list.current, isError: true }
    const html = render()
    expect(html).toContain('공고를 불러오지 못했어요')
    expect(html).toContain('다시 시도')
    expect(html).not.toContain('조건에 맞는')
    expect(html).not.toContain('공고 0개')
  })

  it('shows the empty state only after an empty answer', () => {
    list.current = { ...list.current, isSuccess: true, data: { pages: [{ data: [], page: { total: 0 } }] } }
    const html = render()
    expect(html).toContain('공고 0개')
    expect(html).not.toContain('공고를 불러오지 못했어요')
  })
})
