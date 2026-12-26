// @vitest-environment happy-dom
import { ApiError } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import PostingPage from './posting-page'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const get = vi.hoisted(() => vi.fn())

vi.mock('../../features/postings', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/features/postings')>()),
  postingsGet: get,
}))

const UUID = '00000000-0000-4000-8000-000000000000'

const textAt = async (id: string) => {
  const host = document.createElement('div')
  const root = createRoot(host)
  await act(async () => {
    root.render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter initialEntries={[`/postings/${id}`]}>
          <Routes>
            <Route path="/postings/:id" element={<PostingPage notFound={<p>없는 페이지</p>} />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )
  })
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  const text = host.textContent
  const robots = document.querySelector('meta[name="robots"]')?.getAttribute('content')
  act(() => root.unmount())
  return { text, robots }
}

describe('a posting that cannot be shown', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('shows the not-found page without asking the server when the id is not a UUID', async () => {
    const page = await textAt('nothing')
    expect(page.text).toBe('없는 페이지')
    expect(page.robots).toContain('noindex')
    expect(get).not.toHaveBeenCalled()
  })

  it('says the posting is closed or gone for a 404 answer, with the way to the list', async () => {
    get.mockRejectedValue(new ApiError('resource not found', 'NOT_FOUND', 404))
    const page = await textAt(UUID)
    expect(page.text).toContain('마감됐거나 없는 공고예요')
    expect(page.text).toContain('공고 목록으로 가기')
    expect(page.robots).toContain('noindex')
    expect(document.title).toContain('마감됐거나 없는 공고예요')
  })

  it('keeps the load failure with a retry for any other error', async () => {
    get.mockRejectedValue(new Error('down'))
    expect((await textAt(UUID)).text).toContain('다시 시도')
  })
})
