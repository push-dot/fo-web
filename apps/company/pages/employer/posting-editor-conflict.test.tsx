// @vitest-environment happy-dom
import { ApiError } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import PostingEditorPage from './posting-editor-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const api = vi.hoisted(() => ({ get: vi.fn(), update: vi.fn(), close: vi.fn() }))

vi.mock('../../../../packages/features/postings/api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/features/postings/api/fetchers')>()),
  postingsGet: api.get,
  postingsUpdate: api.update,
  postingsClose: api.close,
}))

const posting = { id: 'p1', title: '처음 제목', description: '일', requirements: [], preferred: [], jobCategory: 'dev', careerMin: 0, careerMax: null, location: '서울', employmentType: 'full_time', deadline: null, skills: [], imageUrl: null, revision: 1, status: 'OPEN' }

const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))

describe('a posting a colleague changed first', () => {
  it('keeps what was typed, takes the rest, names the field both changed and saves on the new revision', async () => {
    api.get.mockResolvedValueOnce(posting).mockResolvedValue({ ...posting, title: '동료 제목', location: '부산', revision: 2 })
    api.update.mockRejectedValueOnce(new ApiError('resource was modified', 'REVISION_CONFLICT', 409, undefined, '새로 고쳐 주세요.')).mockResolvedValue({})
    const container = document.body.appendChild(document.createElement('div'))
    const root = createRoot(container)
    await act(async () =>
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <RouterProvider router={createMemoryRouter([{ path: '/:id', element: <PostingEditorPage /> }, { path: '*', element: <p /> }], { initialEntries: ['/p1'] })} />
        </QueryClientProvider>,
      ),
    )
    await settle()
    const title = container.querySelector<HTMLInputElement>('#posting-form input')
    if (!title) throw new Error('no title')
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(title, '내 제목')
      title.dispatchEvent(new Event('input', { bubbles: true }))
    })
    const save = () => act(async () => container.querySelector<HTMLButtonElement>('button[form=posting-form]')?.click())
    await save()
    await settle()
    await settle()

    expect(title.value).toBe('내 제목')
    expect(container.textContent).toContain('동료도 바꾼 칸(공고 제목)은 입력한 내용을 그대로 뒀어요')

    await save()
    await settle()
    expect(api.update.mock.calls[1]?.[1]).toMatchObject({ title: '내 제목', location: '부산', expectedRevision: 2 })
    act(() => root.unmount())
  })
})

const conflict = () => new ApiError('resource was modified', 'REVISION_CONFLICT', 409)

const open = async () => {
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={createMemoryRouter([{ path: '/:id', element: <PostingEditorPage /> }, { path: '*', element: <p>posting list</p> }], { initialEntries: ['/p1'] })} />
      </QueryClientProvider>,
    ),
  )
  await settle()
  return { container, done: () => (act(() => root.unmount()), container.remove()) }
}

const click = async (selector: () => HTMLElement | null | undefined) => {
  await act(async () => selector()?.click())
  await settle()
  await settle()
}

describe('a second press after an answer that was lost', () => {
  it('goes to the list when the server already holds what was typed', async () => {
    api.get.mockReset().mockResolvedValueOnce(posting).mockResolvedValue({ ...posting, title: '내 제목', revision: 2 })
    api.update.mockReset().mockRejectedValue(conflict())
    const page = await open()
    const title = page.container.querySelector<HTMLInputElement>('#posting-form input')!
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(title, '내 제목')
      title.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await click(() => page.container.querySelector<HTMLButtonElement>('button[form=posting-form]'))
    expect(page.container.textContent).toBe('posting list')
    page.done()
  })

  it('shows the posting as closed without speaking of a colleague', async () => {
    api.get.mockReset().mockResolvedValueOnce(posting).mockResolvedValue({ ...posting, status: 'CLOSED', closedAt: '2026-12-26T00:00:00Z', revision: 2 })
    api.close.mockRejectedValue(conflict())
    const page = await open()
    await click(() => page.container.querySelector<HTMLButtonElement>('.editor-close'))
    await click(() => [...document.querySelectorAll<HTMLButtonElement>('[role=dialog] button')].at(-1))
    expect(page.container.querySelector<HTMLButtonElement>('.editor-close')?.disabled).toBe(true)
    expect(page.container.querySelector('[role=alert]')).toBeNull()
    page.done()
  })
})

describe('a write whose answer does not arrive', () => {
  const unanswered = () => new ApiError('fetch failed', 'NETWORK', 0)

  it('does not say the posting was not saved', async () => {
    api.get.mockReset().mockResolvedValue(posting)
    api.update.mockReset().mockRejectedValue(unanswered())
    const page = await open()
    await click(() => page.container.querySelector<HTMLButtonElement>('button[form=posting-form]'))
    expect(page.container.querySelector('#posting-form [role=alert]')?.textContent).toBe('연결이 끊겨서 저장됐는지 확인하지 못했어요. 다시 눌러 주세요.')
    page.done()
  })

  it('does not say the posting was not closed', async () => {
    api.get.mockReset().mockResolvedValue(posting)
    api.close.mockReset().mockRejectedValue(unanswered())
    const page = await open()
    await click(() => page.container.querySelector<HTMLButtonElement>('.editor-close'))
    await click(() => [...document.querySelectorAll<HTMLButtonElement>('[role=dialog] button')].at(-1))
    expect(page.container.querySelector('#posting-form [role=alert]')?.textContent).toBe('연결이 끊겨서 마감됐는지 확인하지 못했어요. 다시 눌러 주세요.')
    page.done()
  })
})
