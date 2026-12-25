// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { sessionStore } from '@web/core/session/session'
import PostingEditorPage from './posting-editor-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const api = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('../../../../src/features/postings/api/fetchers', async (importOriginal) => ({ ...(await importOriginal<typeof import('../../../../src/features/postings/api/fetchers')>()), postingsGet: api.get }))

const posting = { id: 'p1', title: '처음 제목', description: '일', requirements: [], preferred: [], jobCategory: 'dev', careerMin: 0, careerMax: null, location: '서울', employmentType: 'full_time', deadline: null, skills: [], imageUrl: null, revision: 1, status: 'OPEN' }

const signIn = () => sessionStore.save({ accessToken: 'a', refreshToken: 'r', expiresIn: 900, user: { id: 'u', displayName: '김관리', locale: 'ko', accountType: 'EMPLOYER', companyId: null, companyRole: null } })

const open = async () => {
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={createMemoryRouter([{ path: '/:id', element: <PostingEditorPage /> }], { initialEntries: ['/p1'] })} />
      </QueryClientProvider>,
    ),
  )
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
  const [title, location] = [...container.querySelectorAll<HTMLInputElement>('#posting-form input:not([type=date])')]
  return { container, root, title, location }
}

afterEach(() => {
  sessionStore.clear()
  sessionStorage.clear()
  document.body.innerHTML = ''
})

describe('a draft restored after the session ran out', () => {
  it('keeps what was typed and takes what a colleague changed in other fields', async () => {
    signIn()
    api.get.mockResolvedValue(posting)
    const first = await open()
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(first.title, '내 제목')
      first.title?.dispatchEvent(new Event('input', { bubbles: true }))
    })
    sessionStore.expire()
    act(() => first.root.unmount())

    signIn()
    api.get.mockResolvedValue({ ...posting, location: '부산', revision: 2 })
    const second = await open()
    expect(second.title?.value).toBe('내 제목')
    expect(second.location?.value).toBe('부산')
    act(() => second.root.unmount())
  })

  it('lays an old draft without its starting state over the posting as before', async () => {
    signIn()
    sessionStorage.setItem(`${(await import('@web/core/session/constants')).UNSAVED_PREFIX}u:posting:p1`, JSON.stringify({ title: '내 제목', location: '서울' }))
    api.get.mockResolvedValue({ ...posting, location: '부산', revision: 2 })
    const page = await open()
    expect(page.title?.value).toBe('내 제목')
    expect(page.location?.value).toBe('서울')
    act(() => page.root.unmount())
  })
})
