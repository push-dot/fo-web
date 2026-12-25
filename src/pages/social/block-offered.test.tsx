// @vitest-environment happy-dom
import type { Comment, Profile } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CommentItem } from '../../features/social'
import { ProfileTools } from '../../features/profile'
import { sessionStore } from '../../shared/auth/session'
import PostPage from './post-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const flag = vi.hoisted(() => ({ offered: false, edit: false }))

vi.mock('../../features/settings/constants', async (original) => ({
  ...(await original<typeof import('../../features/settings/constants')>()),
  get BLOCK_OFFERED() {
    return flag.offered
  },
}))
vi.mock('../../features/social/constants', async (original) => ({
  ...(await original<typeof import('../../features/social/constants')>()),
  get EDIT_OFFERED() {
    return flag.edit
  },
}))
vi.mock('../../features/social/api/hooks', async (original) => ({
  ...(await original<typeof import('../../features/social/api/hooks')>()),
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
        <MemoryRouter initialEntries={[path]}>{node}</MemoryRouter>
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
    <Routes>
      <Route path="/posts/:id" element={<PostPage />} />
    </Routes>,
    '/posts/p1',
  )

beforeEach(() => sessionStore.save({ ...session }))

afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()))
  sessionStore.clear()
  document.body.innerHTML = ''
})

describe.each([true, false])('with the block action offered: %s', (offered) => {
  beforeEach(() => {
    flag.offered = offered
  })

  it('on another person’s post', async () => {
    await onPost()
    expect((await menuItems('더 보기')).includes('차단하기')).toBe(offered)
  })

  it('on another person’s comment and reply', async () => {
    await show(<CommentItem comment={comment} reply onReply={() => undefined} onDelete={async () => undefined} onDeleted={() => undefined} />)
    expect((await menuItems('남의 댓글 댓글 메뉴')).includes('차단하기')).toBe(offered)
  })

  it('on another person’s profile', async () => {
    await show(<ProfileTools profile={profile()} />)
    expect((await menuItems('더 보기')).includes('차단하기')).toBe(offered)
  })

  it('offers reporting beside it', async () => {
    await show(<CommentItem comment={comment} onReply={() => undefined} onDelete={async () => undefined} onDeleted={() => undefined} />)
    expect((await menuItems('남의 댓글 댓글 메뉴')).includes('신고하기')).toBe(offered)
  })

  it('still undoes a block from the blocked profile', async () => {
    await show(<ProfileTools profile={profile(true)} />)
    expect(await menuItems('더 보기')).toContain('차단 해제')
  })
})

describe.each([true, false])('with editing offered: %s', (offered) => {
  beforeEach(() => {
    flag.edit = offered
  })

  it('on one’s own comment', async () => {
    await show(<CommentItem comment={{ ...comment, author: { id: 'u1', displayName: '다솜' } }} onReply={() => undefined} onDelete={async () => undefined} onDeleted={() => undefined} onEdit={async () => undefined} />)
    expect((await menuItems('남의 댓글 댓글 메뉴')).includes('수정하기')).toBe(offered)
  })
})
