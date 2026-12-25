// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import PostingsPage from './postings-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

vi.mock('../../../../src/features/postings/api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../../src/features/postings/api/fetchers')>()),
  postingsMine: () => Promise.resolve({ data: [{ id: 'p1', title: '백엔드', status: 'OPEN', location: '서울', career: 'NEWCOMER', employment: 'FULL_TIME', applicantCount: 0, revision: 1 }], page: { hasMore: false, nextCursor: null } }),
}))

const roots: Root[] = []

afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()))
  document.body.innerHTML = ''
})

describe('a posting filter with nothing in it', () => {
  it('does not say that no posting was registered', async () => {
    const container = document.body.appendChild(document.createElement('div'))
    const root = createRoot(container)
    roots.push(root)
    await act(async () =>
      root.render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
          <RouterProvider router={createMemoryRouter([{ path: '/', element: <PostingsPage /> }])} />
        </QueryClientProvider>,
      ),
    )
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
    const closed = [...container.querySelectorAll<HTMLButtonElement>('.chips button')].find((button) => button.textContent?.startsWith('마감'))
    act(() => closed?.click())

    expect(container.textContent).toContain('마감한 공고가 없어요')
    expect(container.textContent).not.toContain('등록한 공고가 없어요')
  })
})
