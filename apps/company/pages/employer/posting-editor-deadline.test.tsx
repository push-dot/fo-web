// @vitest-environment happy-dom
import { ApiError } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import PostingEditorPage from './posting-editor-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const api = vi.hoisted(() => ({ get: vi.fn(), create: vi.fn(), update: vi.fn() }))

vi.mock('../../../../packages/features/postings/api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/features/postings/api/fetchers')>()),
  postingsGet: api.get,
  postingsCreate: api.create,
  postingsUpdate: api.update,
}))

const posting = (status: 'OPEN' | 'DRAFT') => ({ id: 'p1', title: '검사', description: '일', requirements: [], preferred: [], jobCategory: 'dev', careerMin: 0, careerMax: null, location: '서울', employmentType: 'full_time', deadline: '2020-01-01', skills: [], imageUrl: null, revision: 1, status })
const roots: Root[] = []

const open = async (path: string) => {
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  roots.push(root)
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
        <RouterProvider router={createMemoryRouter([{ path: '/new', element: <PostingEditorPage /> }, { path: '/:id', element: <PostingEditorPage /> }, { path: '*', element: <p /> }], { initialEntries: [path === '/new' ? { pathname: path, state: { title: '검사', description: '일' } } : path] })} />
      </QueryClientProvider>,
    ),
  )
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
  return container
}

const press = async (container: HTMLElement, label: string) => {
  const button = [...container.querySelectorAll('button')].find((item) => item.textContent === label)
  if (!button) throw new Error(label)
  await act(async () => button.click())
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
}

const stopped = '마감일은 오늘부터 고를 수 있어요.'

beforeEach(() => vi.clearAllMocks())
afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()))
  document.body.innerHTML = ''
})

describe('a deadline in the past', () => {
  it.each(['공고 올리기', '초안으로 저장'])('stops a new posting at the field on %s', async (label) => {
    const container = await open('/new')
    const date = container.querySelector<HTMLInputElement>('input[type=date]')
    expect(date?.min).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    if (!date) throw new Error('no date field')
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(date, '2020-01-01')
      date.dispatchEvent(new Event('input', { bubbles: true }))
    })
    const place = container.querySelector<HTMLInputElement>('input[maxlength="80"]')!
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(place, '서울')
      place.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await press(container, label)
    expect(container.querySelector('label.err [role=alert]')?.textContent).toBe(stopped)
    expect(api.create).not.toHaveBeenCalled()
  })

  it('lets an old posting keep its deadline while another field is saved', async () => {
    api.get.mockResolvedValue(posting('OPEN'))
    api.update.mockResolvedValue({})
    const container = await open('/p1')
    await press(container, '공고 올리기')
    expect(api.update).toHaveBeenCalledTimes(1)
  })

  it('stops a saved draft with a past day from being published', async () => {
    api.get.mockResolvedValue(posting('DRAFT'))
    const container = await open('/p1')
    await press(container, '공고 올리기')
    expect(container.textContent).toContain(stopped)
    expect(api.update).not.toHaveBeenCalled()
  })

  it('shows the server refusal of the deadline at the field', async () => {
    api.get.mockResolvedValue(posting('OPEN'))
    api.update.mockRejectedValue(new ApiError('deadline', 'VALIDATION_ERROR', 422, { field: 'deadline' }))
    const container = await open('/p1')
    await press(container, '공고 올리기')
    expect(container.querySelector('label.err [role=alert]')?.textContent).toBe(stopped)
  })
})
