// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import ApplicantsPage from './applicants-page'
import PostingsPage from './postings-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

vi.mock('../../../../src/features/postings/api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../../src/features/postings/api/fetchers')>()),
  postingsMine: () => Promise.resolve({ data: [], page: { hasMore: false, nextCursor: null } }),
  postingsGet: () => new Promise(() => undefined),
}))

vi.mock('../../../../src/features/applications/api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../../src/features/applications/api/fetchers')>()),
  postingsApplicants: () => new Promise(() => undefined),
  postingsApplicantCounts: () => new Promise(() => undefined),
}))

const roots: Root[] = []
afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()))
  document.body.innerHTML = ''
})

const open = async (path: string, pattern: string, page: ReactNode) => {
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  roots.push(root)
  const router = createMemoryRouter([{ path: pattern, element: page }], { initialEntries: [path] })
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  )
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
  return { container, router }
}

const press = (container: HTMLElement, label: string) => act(async () => [...container.querySelectorAll('button')].find((item) => item.textContent?.startsWith(label))?.click())

describe('list choices in the address', () => {
  it('reads and writes the posting filter', async () => {
    const { container, router } = await open('/p?filter=closed', '/p', <PostingsPage />)
    expect(container.querySelector('[aria-pressed=true]')?.textContent).toContain('마감')
    await press(container, '초안')
    expect(router.state.location.search).toBe('?filter=draft')
    await press(container, '전체')
    expect(router.state.location.search).toBe('')
  })

  it('reads and writes the applicant tab', async () => {
    const { container, router } = await open('/a/p1?stage=INTERVIEW', '/a/:id', <ApplicantsPage />)
    expect(container.querySelector('[role=tab][aria-selected=true]')?.textContent).toContain('면접')
    await press(container, '합격')
    expect(router.state.location.search).toBe('?stage=OFFER')
    await press(container, '전체')
    expect(router.state.location.search).toBe('')
  })
})
