// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { sessionStore } from '@web/core/session/session'
import PostPage from './post-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const api = vi.hoisted(() => ({ postsGet: vi.fn(), postsComments: vi.fn(), postsComment: vi.fn(), postsDelete: vi.fn(), postsDeleteComment: vi.fn() }))

vi.mock('../../../packages/core/api/operations', async (original) => ({ ...(await original<object>()), ...api }))

const me = { id: 'u1', displayName: '다솜' }
const other = { id: 'u2', displayName: '하늘' }
const at = '2026-12-25T00:00:00.000Z'
const session = { accessToken: 'a', refreshToken: 'r', expiresIn: 900, user: { ...me, locale: 'ko', accountType: 'PERSONAL', companyId: null, companyRole: null } } as const
const roots: Root[] = []

const open = async () => {
  const router = createMemoryRouter(
    [
      { path: '/social', element: <main><h1>소셜</h1></main> },
      { path: '/posts/:id', element: <PostPage /> },
    ],
    { initialEntries: ['/social'] },
  )
  const page = document.body.appendChild(document.createElement('div'))
  const root = createRoot(page)
  roots.push(root)
  const client = new QueryClient()
  await act(async () => root.render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>))
  await act(async () => router.navigate('/posts/p1'))
  await settle()
  return { page, router, client }
}

const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
const buttons = (label: string) => [...document.querySelectorAll('button')].filter((item) => item.textContent === label || item.getAttribute('aria-label') === label)
const click = (label: string, index = 0) => act(async () => buttons(label)[index]!.click())

beforeEach(() => {
  sessionStore.save({ ...session })
  api.postsGet.mockResolvedValue({ id: 'p1', category: 'DAILY', title: '첫 글', body: '본문', imageUrls: [], author: me, commentCount: 1, viewCount: 1, createdAt: at })
  api.postsComments.mockResolvedValue({
    data: [
      { id: 'c1', body: '삭제된 댓글이에요', author: { id: '', displayName: '' }, createdAt: at, deleted: true },
      { id: 'c2', parentId: 'c1', body: '남은 답글', author: other, createdAt: at, deleted: false },
    ],
    page: { hasMore: false, nextCursor: null },
  })
})

afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()))
  sessionStore.clear()
  document.body.innerHTML = ''
  vi.resetAllMocks()
})

describe('the post page', () => {
  it('counts no deleted place and replies under one to the reply itself', async () => {
    api.postsComment.mockResolvedValue({})
    const { page } = await open()
    expect(page.querySelector('.post-comments h2')?.textContent).toBe('댓글 1')
    expect(buttons('답글 달기')).toHaveLength(1)
    await click('답글 달기')
    const box = page.querySelector('textarea')!
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(box, '네')
      box.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await click('답글 달기', 1)
    expect(api.postsComment).toHaveBeenCalledWith('p1', '@하늘 네', 'c2')
  })

  it('goes back to the list after deleting the post and forgets it', async () => {
    api.postsDelete.mockResolvedValue(undefined)
    const { router, client } = await open()
    await click('더 보기')
    await click('삭제하기')
    expect(document.body.textContent).toContain('댓글과 사진도 함께 삭제되고, 되돌릴 수 없어요.')
    await act(async () => (document.querySelector('.sheet-actions .btn.danger') as HTMLButtonElement).click())
    await settle()
    expect(api.postsDelete).toHaveBeenCalledWith('p1')
    expect(router.state.location.pathname).toBe('/social')
    expect(client.getQueryData(['post', 'p1'])).toBeUndefined()
    expect(client.getQueryData(['comments', 'p1'])).toBeUndefined()
  })
})
