// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { sessionStore } from '../../../shared/auth/session'
import ProfileForm from './profile-form'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

vi.mock('../api/hooks', () => ({
  useMyProfile: () => ({
    isError: false,
    data: { displayName: '다솜', headline: '', intro: '', careers: [], skills: [], careerStatus: null, jobCategory: null, tenureYears: null, avatarUrl: null, followerCount: 0 },
  }),
}))

vi.mock('../api/fetchers', () => ({ meUpdateProfile: async () => ({ displayName: '다솜', headline: '쓰던 글', intro: '', careers: [], skills: [] }), uploadAvatar: vi.fn() }))

const roots: Root[] = []
const session = { accessToken: 'a', refreshToken: 'r', expiresIn: 900, user: { id: 'u1', displayName: '다솜', locale: 'ko', accountType: 'PERSONAL', companyId: null, companyRole: null } } as const

const open = async () => {
  const router = createMemoryRouter(
    [
      { path: '/me', element: <ProfileForm /> },
      { path: '/social', element: <p>social</p> },
    ],
    { initialEntries: ['/social', '/me?edit=1'], initialIndex: 1 },
  )
  const page = document.body.appendChild(document.createElement('div'))
  const root = createRoot(page)
  roots.push(root)
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  )
  return { page, router, root }
}

const headline = (page: HTMLElement) => page.querySelectorAll('input:not([type="file"])')[1] as HTMLInputElement

const type = (input: HTMLInputElement, value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })

const press = (label: string) => act(async () => [...document.querySelectorAll('button')].find((button) => button.textContent === label)!.click())

beforeEach(() => sessionStore.save({ ...session }))

afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()))
  sessionStore.clear()
  window.sessionStorage.clear()
  document.body.innerHTML = ''
})

describe('leaving the profile editor', () => {
  it('asks before a link or the back button drops typed text', async () => {
    const { page, router } = await open()
    await type(headline(page), '쓰던 글')
    await act(async () => router.navigate(-1))
    expect(document.body.textContent).toContain('저장하지 않고 나갈까요?')
    await press('계속 쓰기')
    expect(headline(page).value).toBe('쓰던 글')
    await act(async () => router.navigate('/social'))
    await press('나가기')
    expect(page.textContent).toContain('social')
  })

  it('closes the editor without a question once saved', async () => {
    const { page } = await open()
    await type(headline(page), '쓰던 글')
    await press('저장')
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
    expect(page.querySelector('.mp-edit')).toBeNull()
    expect(document.body.textContent).not.toContain('저장하지 않고 나갈까요?')
  })

  it('does not ask when nothing changed', async () => {
    const { page, router } = await open()
    await act(async () => router.navigate('/social'))
    expect(page.textContent).toContain('social')
  })

  it('warns when the tab closes with typed text', async () => {
    const { page } = await open()
    const close = () => {
      const event = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(event)
      return event.defaultPrevented
    }
    expect(close()).toBe(false)
    await type(headline(page), '쓰던 글')
    expect(close()).toBe(true)
  })

  it('brings the text back after the session ran out', async () => {
    const first = await open()
    await type(headline(first.page), '쓰던 글')
    act(() => {
      sessionStore.expire()
      first.root.unmount()
    })
    roots.length = 0
    document.body.innerHTML = ''
    sessionStore.save({ ...session })
    const { page } = await open()
    expect(headline(page).value).toBe('쓰던 글')
    expect(page.textContent).toContain('다시 불러왔어요')
  })

  const leaveWith = async (end: () => void) => {
    const first = await open()
    await type(headline(first.page), '쓰던 글')
    act(() => {
      end()
      first.root.unmount()
    })
    roots.length = 0
    document.body.innerHTML = ''
  }

  const kept = () => Object.keys(window.sessionStorage).filter((key) => key.startsWith('push-unsaved:'))

  it('keeps nothing when the person signs out on purpose', async () => {
    window.sessionStorage.setItem('push-unsaved:u1:posting-new', '{}')
    await leaveWith(() => sessionStore.clear())
    expect(kept()).toEqual([])
  })

  it('removes the kept text when another person signs in', async () => {
    await leaveWith(() => sessionStore.expire())
    expect(kept()).toEqual(['push-unsaved:u1:profile'])
    sessionStore.save({ ...session, user: { ...session.user, id: 'u2' } })
    expect(kept()).toEqual([])
  })
})
