// @vitest-environment happy-dom
import type { Comment, Profile } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CommentItem } from '@web/features/social'
import { ProfileTools } from '@web/features/profile'
import { sessionStore } from '@web/core/session/session'
import PostPage from './post-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

vi.mock('../../features/social/api/hooks', async (original) => ({
  ...(await original<typeof import('@web/features/social/api/hooks')>()),
  usePost: () => ({ data: { id: 'p1', category: 'dev', title: '글', body: '본문', imageUrls: [], author: { id: 'u2', displayName: '하늘' }, createdAt: '2026-12-01T00:00:00.000Z', viewCount: 0, commentCount: 0 }, isError: false, refetch: () => undefined }),
  usePostComments: () => ({ data: { data: [] }, isLoading: false, isError: false, isSuccess: true, refetch: () => undefined }),
}))

const session = { accessToken: 'a', refreshToken: 'r', expiresIn: 900, user: { id: 'u1', displayName: '다솜', locale: 'ko', accountType: 'PERSONAL', companyId: null, companyRole: null } } as const
const other = { id: 'u2', displayName: '하늘' }
const comment = { id: 'c1', body: '남의 댓글', author: other, createdAt: '2026-12-01T00:00:00.000Z', deleted: false } as Comment
const profile = (blocked?: boolean) => ({ userId: 'u2', displayName: '하늘', blocked }) as unknown as Profile

const roots: Root[] = []

const show = async (node: ReactNode, path = '/') => {
  const root = createRoot(document.body.appendChild(document.createElement('div')))
  roots.push(root)
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={createMemoryRouter([{ path: path.startsWith('/posts/') ? '/posts/:id' : '*', element: node }], { initialEntries: [path] })} />
      </QueryClientProvider>,
    ),
  )
}

const menuItems = async (label: string) => {
  const open = document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)
  if (!open) return []
  await act(async () => open.click())
  return [...document.querySelectorAll('[role="menuitem"]')].map((item) => item.textContent)
}

const onPost = () =>
  show(
    <PostPage />,
    '/posts/p1',
  )

beforeEach(() => sessionStore.save({ ...session }))

afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()))
  sessionStore.clear()
  document.body.innerHTML = ''
})

describe('what another person’s things offer', () => {
  it('blocking on a post', async () => {
    await onPost()
    expect(await menuItems('더 보기')).toContain('차단하기')
  })

  it('blocking on a comment and a reply', async () => {
    await show(<CommentItem comment={comment} reply onReply={() => undefined} onDelete={async () => undefined} onDeleted={() => undefined} />)
    expect(await menuItems('남의 댓글 댓글 메뉴')).toContain('차단하기')
  })

  it('blocking on a profile', async () => {
    await show(<ProfileTools profile={profile()} />)
    expect(await menuItems('더 보기')).toContain('차단하기')
  })

  it('reporting beside it', async () => {
    await show(<CommentItem comment={comment} onReply={() => undefined} onDelete={async () => undefined} onDeleted={() => undefined} />)
    expect(await menuItems('남의 댓글 댓글 메뉴')).toContain('신고하기')
  })

  it('undoing a block from the blocked profile', async () => {
    await show(<ProfileTools profile={profile(true)} />)
    expect(await menuItems('더 보기')).toContain('차단 해제')
  })
})

describe('what one’s own comment offers', () => {
  it('editing', async () => {
    await show(<CommentItem comment={{ ...comment, author: { id: 'u1', displayName: '다솜' } }} onReply={() => undefined} onDelete={async () => undefined} onDeleted={() => undefined} onEdit={async () => undefined} />)
    expect(await menuItems('남의 댓글 댓글 메뉴')).toContain('수정하기')
  })
})
