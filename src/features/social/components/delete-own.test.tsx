// @vitest-environment happy-dom
import type { Comment, Post } from '@push/api-client'
import { ApiError } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { sessionStore } from '@web/core/session/session'
import { postsDelete, postsDeleteComment } from '../api/fetchers'
import { purgePost } from '../utils/purge-post'
import CommentItem from './comment-item'
import PostCard from './post-card'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const calls = vi.hoisted(() => ({ post: vi.fn(), comment: vi.fn() }))

vi.mock('../../../../packages/core/api/operations', () => ({ postsDelete: calls.post, postsDeleteComment: calls.comment }))

const session = { accessToken: 'a', refreshToken: 'r', expiresIn: 900, user: { id: 'u1', displayName: '다솜', locale: 'ko', accountType: 'PERSONAL', companyId: null, companyRole: null } } as const
const post = (authorId: string): Post => ({ id: 'p1', category: 'DAILY', title: '첫 글', body: '본문', imageUrls: [], author: { id: authorId, displayName: '다솜' }, commentCount: 0, viewCount: 0, createdAt: '2026-12-25T00:00:00.000Z' }) as unknown as Post
const comment = (over: Partial<Comment>): Comment => ({ id: 'c1', body: '좋은 글이에요', author: { id: 'u1', displayName: '다솜' }, createdAt: '2026-12-25T00:00:00.000Z', deleted: false, ...over }) as Comment

const roots: Root[] = []
const deleted = vi.fn()

const show = async (node: ReactNode) => {
  const page = document.body.appendChild(document.createElement('main'))
  const root = createRoot(page)
  roots.push(root)
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>{node}</MemoryRouter>
      </QueryClientProvider>,
    ),
  )
  return page
}

const commentView = (over: Partial<Comment> = {}) => show(<CommentItem comment={comment(over)} onReply={() => undefined} onDelete={() => postsDeleteComment('p1', 'c1')} onDeleted={deleted} />)
const button = (label: string) => [...document.querySelectorAll('button')].find((item) => item.textContent === label || item.getAttribute('aria-label') === label)
const click = (label: string) => act(async () => button(label)!.click())
const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
const ask = async () => {
  await click('좋은 글이에요 댓글 메뉴')
  await click('삭제하기')
}
const confirm = async () => {
  await act(async () => (document.querySelector('.sheet-actions .btn.danger') as HTMLButtonElement).click())
  await settle()
}

beforeEach(() => sessionStore.save({ ...session }))

afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()))
  sessionStore.clear()
  document.body.innerHTML = ''
  vi.resetAllMocks()
})

describe('deleting one’s own comment', () => {
  it('offers delete only on the reader’s own comment', async () => {
    await commentView({ author: { id: 'u2', displayName: '하늘' } })
    await click('좋은 글이에요 댓글 메뉴')
    expect(button('신고하기')).toBeDefined()
    expect(button('삭제하기')).toBeUndefined()
    expect(button('수정하기')).toBeUndefined()
  })

  it('asks first, sends once on a double press and reports success', async () => {
    calls.comment.mockResolvedValue(undefined)
    await commentView()
    await ask()
    expect(document.querySelector('[role="dialog"][aria-label="댓글을 삭제할까요?"]')?.textContent).toContain('삭제하면 되돌릴 수 없어요.')
    const send = document.querySelector('.sheet-actions .btn.danger') as HTMLButtonElement
    await act(async () => {
      send.click()
      send.click()
    })
    await settle()
    expect(calls.comment).toHaveBeenCalledTimes(1)
    expect(calls.comment).toHaveBeenCalledWith('p1', 'c1')
    expect(deleted).toHaveBeenCalledTimes(1)
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  it('treats 404 as deleted', async () => {
    calls.comment.mockRejectedValue(new ApiError('gone', 'NOT_FOUND', 404))
    await commentView()
    await ask()
    await confirm()
    expect(deleted).toHaveBeenCalledTimes(1)
  })

  it.each([
    [403, '댓글을 삭제하지 못했어요. 내가 쓴 댓글만 삭제할 수 있어요.'],
    [500, '댓글을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.'],
  ])('says in the dialog that a %i did not delete it', async (status, words) => {
    calls.comment.mockRejectedValue(new ApiError('no', 'X', status))
    await commentView()
    await ask()
    await confirm()
    expect(document.querySelector('[role="alert"]')?.textContent).toBe(words)
    expect(deleted).not.toHaveBeenCalled()
  })

  it('shows a deleted place as its sentence only', async () => {
    const page = await commentView({ deleted: true, body: '삭제된 댓글이에요', author: { id: '', displayName: '' } })
    expect(page.textContent).toBe('삭제된 댓글이에요')
    expect(page.querySelector('button, a, img')).toBeNull()
  })
})

describe('deleting one’s own post', () => {
  it('puts the menu on the reader’s own card only', async () => {
    const other = await show(<PostCard post={post('u2')} />)
    expect(other.querySelector('button')).toBeNull()
    const own = await show(<PostCard post={post('u1')} />)
    expect(own.querySelector('button')?.getAttribute('aria-label')).toBe('첫 글 글 메뉴')
  })

  it('leaves focus on the page heading once the dialog is gone', async () => {
    let answer = () => {}
    calls.post.mockReturnValue(new Promise<void>((resolve) => (answer = resolve)))
    const page = await show(
      <>
        <h1>소셜</h1>
        <PostCard post={post('u1')} />
      </>,
    )
    await click('첫 글 글 메뉴')
    await click('삭제하기')
    await confirm()
    await act(async () => answer())
    await settle()
    expect(document.activeElement).toBe(page.querySelector('h1'))
  })

  it('sends the DELETE and counts 404 as done', async () => {
    calls.post.mockRejectedValue(new ApiError('gone', 'NOT_FOUND', 404))
    await expect(postsDelete('p1')).resolves.toBeUndefined()
    calls.post.mockRejectedValue(new ApiError('no', 'FORBIDDEN', 403))
    await expect(postsDelete('p1')).rejects.toThrow()
  })

  it('takes the post out of every list and lowers the counts', () => {
    const client = new QueryClient()
    const list = () => ({ data: [post('u1')], page: { hasMore: false, nextCursor: null, total: 3 } })
    client.setQueryData(['posts', null], { pages: [list()], pageParams: [undefined] })
    client.setQueryData(['posts', 'popular'], list())
    client.setQueryData(['my-posts'], list())
    client.setQueryData(['my-commented-posts'], list())
    client.setQueryData(['search', 'posts', '첫'], list())
    client.setQueryData(['post', 'p1'], post('u1'))
    purgePost(client, 'p1')
    expect(client.getQueryData<{ pages: { data: Post[] }[] }>(['posts', null])?.pages[0]?.data).toEqual([])
    for (const key of [['posts', 'popular'], ['my-posts'], ['my-commented-posts'], ['search', 'posts', '첫']])
      expect(client.getQueryData(key)).toMatchObject({ data: [], page: { total: 2 } })
    expect(client.getQueryData(['post', 'p1'])).toBeUndefined()
  })
})
