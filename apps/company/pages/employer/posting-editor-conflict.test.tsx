// @vitest-environment happy-dom
import { ApiError } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import PostingEditorPage from './posting-editor-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const api = vi.hoisted(() => ({ get: vi.fn(), update: vi.fn() }))

vi.mock('../../../../src/features/postings/api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../../src/features/postings/api/fetchers')>()),
  postingsGet: api.get,
  postingsUpdate: api.update,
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
