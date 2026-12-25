// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ProfileForm from './profile-form'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

vi.mock('../api/hooks', () => ({
  useMyProfile: () => ({
    isError: false,
    data: { displayName: '다솜', headline: '', intro: '', careers: [], skills: [], careerStatus: null, jobCategory: null, tenureYears: null, avatarUrl: null, followerCount: 0 },
  }),
}))

const open = async () => {
  const container = document.body.appendChild(document.createElement('div'))
  await act(async () =>
    createRoot(container).render(
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={createMemoryRouter([{ path: '/me', element: <><h1>프로필</h1><ProfileForm /></> }], { initialEntries: ['/me'] })} />
      </QueryClientProvider>,
    ),
  )
  return container
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('ProfileForm focus', () => {
  it('goes to the heading when the form opens and back to the same button on cancel', async () => {
    const page = await open()
    const edit = () => page.querySelectorAll<HTMLButtonElement>('.mp button')[1]!
    edit().focus()
    await act(async () => edit().click())
    expect(document.activeElement).toBe(page.querySelector('h1'))
    const cancel = [...page.querySelectorAll('button')].find((button) => button.textContent === '취소')!
    await act(async () => cancel.click())
    expect(document.activeElement).toBe(edit())
  })
})
