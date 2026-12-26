// @vitest-environment happy-dom
import { ApiError } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { sessionStore } from '@web/core/session/session'
import ApplicantsPage from './applicants-page'
import PostingEditorPage from './posting-editor-page'
import VerifyPage from './verify-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const api = vi.hoisted(() => ({ get: vi.fn(), create: vi.fn() }))

vi.mock('../../../../packages/features/postings/api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/features/postings/api/fetchers')>()),
  postingsGet: api.get,
  postingsCreate: api.create,
}))

vi.mock('../../../../packages/features/applications/api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@web/features/applications/api/fetchers')>()),
  postingsApplicants: () => Promise.reject(new ApiError('gone', 'NOT_FOUND', 404)),
  postingsApplicantCounts: () => Promise.reject(new ApiError('gone', 'NOT_FOUND', 404)),
}))

const signIn = (companyId: string | null) =>
  sessionStore.save({ accessToken: 'a', refreshToken: 'r', expiresIn: 900, user: { id: 'u', displayName: '김관리', locale: 'ko', accountType: 'EMPLOYER', companyId, companyRole: companyId ? 'ADMIN' : null } })

const roots: Root[] = []

const open = async (path: string, pattern: string, page: ReactNode) => {
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  roots.push(root)
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
        <RouterProvider router={createMemoryRouter([{ path: pattern, element: page }, ...(pattern === '/employer/postings' ? [] : [{ path: '/employer/postings', element: <p>posting list</p> }])], { initialEntries: [path] })} />
      </QueryClientProvider>,
    ),
  )
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
  return container
}

const gone = () => api.get.mockRejectedValue(new ApiError('gone', 'NOT_FOUND', 404))

beforeEach(() => signIn(null))

afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()))
  sessionStore.clear()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('company pages for a posting that is gone', () => {
  it('says so on the editor, with a way back and no retry', async () => {
    gone()
    const page = await open('/employer/postings/p1/edit', '/employer/postings/:id/edit', <PostingEditorPage />)
    expect(page.textContent).toContain('공고를 찾을 수 없어요')
    expect(page.textContent).not.toContain('다시 시도')
    expect(page.querySelector('a[href="/employer/postings"]')).not.toBeNull()
  })

  it('says so on the applicant list', async () => {
    gone()
    const page = await open('/employer/postings/p1/applicants', '/employer/postings/:id/applicants', <ApplicantsPage />)
    expect(page.textContent).toContain('공고를 찾을 수 없어요')
    expect(page.textContent).not.toContain('다시 시도')
    expect(page.querySelector('[role="tablist"]')).toBeNull()
  })
})

const fillRequired = async (page: HTMLElement) =>
  act(async () => {
    const [title, place] = [page.querySelector('input')!, page.querySelector<HTMLInputElement>('input[maxlength="80"]')!]
    const set = (field: HTMLInputElement | HTMLTextAreaElement, value: string) => {
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')?.set?.call(field, value)
      field.dispatchEvent(new Event('input', { bubbles: true }))
    }
    set(title, '검사')
    set(place, '서울')
    set(page.querySelector('textarea')!, '일')
  })

describe('posting editor when saving fails', () => {
  it('brings the message into view', async () => {
    api.create.mockRejectedValue(new ApiError('boom', 'INTERNAL', 500))
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(() => undefined)
    const page = await open('/employer/postings/new', '/employer/postings/new', <PostingEditorPage />)
    await fillRequired(page)
    await act(async () => {
      page.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(page.querySelector('[role="alert"]')).not.toBeNull()
    expect(scroll).toHaveBeenCalledWith({ block: 'center' })
  })

  it('leaves for the list without a question once saved', async () => {
    api.create.mockResolvedValue({ id: 'p9' })
    const page = await open('/employer/postings/new', '/employer/postings/new', <PostingEditorPage />)
    await fillRequired(page)
    await act(async () => {
      page.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(page.textContent).toContain('posting list')
    expect(document.body.textContent).not.toContain('저장하지 않고 나갈까요?')
  })
})

describe('business check page', () => {
  it('sends an account that already has a company to its postings', async () => {
    signIn('c1')
    const page = await open('/employer/verify', '/employer/verify', <VerifyPage />)
    expect(page.textContent).toContain('posting list')
  })

  it('stays for an account without one', async () => {
    const page = await open('/employer/verify', '/employer/verify', <VerifyPage />)
    expect(page.querySelector('form')).not.toBeNull()
  })
})
