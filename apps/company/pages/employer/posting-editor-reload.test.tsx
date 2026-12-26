// @vitest-environment happy-dom
import { ApiError } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import PostingEditorPage from './posting-editor-page'
import { EDITOR_FAILED } from '@web/features/postings'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const api = vi.hoisted(() => ({ get: vi.fn(), update: vi.fn() }))

vi.mock('../../../../packages/features/postings/api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/features/postings/api/fetchers')>()),
  postingsGet: api.get,
  postingsUpdate: api.update,
}))

const posting = { id: 'p1', title: '처음 제목', description: '일', requirements: [], preferred: [], jobCategory: 'dev', careerMin: 0, careerMax: null, location: '서울', employmentType: 'full_time', deadline: null, skills: [], imageUrl: null, revision: 1, status: 'OPEN' }

const roots: Root[] = []

const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))

const saveIntoAConflict = async (reload: ApiError) => {
  api.get.mockReset().mockResolvedValueOnce(posting).mockRejectedValue(reload)
  api.update.mockReset().mockRejectedValue(new ApiError('resource was modified', 'REVISION_CONFLICT', 409))
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  roots.push(root)
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } })}>
        <RouterProvider router={createMemoryRouter([{ path: '/:id', element: <PostingEditorPage /> }, { path: '*', element: <p /> }], { initialEntries: ['/p1'] })} />
      </QueryClientProvider>,
    ),
  )
  await settle()
  await act(async () => container.querySelector<HTMLButtonElement>('button[form=posting-form]')?.click())
  for (let turn = 0; turn < 8; turn += 1) await settle()
  return container
}

afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()))
  document.body.innerHTML = ''
})

describe('the reload after a conflict', () => {
  it('keeps the editor and what was typed when it fails', async () => {
    const container = await saveIntoAConflict(new ApiError('network', 'NETWORK_ERROR', 0))
    expect(container.querySelector<HTMLInputElement>('#posting-form input')?.value).toBe('처음 제목')
    expect(container.textContent).toContain(EDITOR_FAILED)
  })

  it('says the posting is gone when it is', async () => {
    const container = await saveIntoAConflict(new ApiError('not found', 'NOT_FOUND', 404))
    expect(container.querySelector('#posting-form')).toBeNull()
  })
})
