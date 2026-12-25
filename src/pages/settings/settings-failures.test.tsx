// @vitest-environment happy-dom
import { ApiError } from '@push/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import FollowRow from '../../features/profile/components/follow-row'
import PostingCard from '../../features/postings/components/posting-card'
import { sessionStore } from '../../shared/auth/session'
import SettingsPage from './settings-page'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const fail = vi.hoisted(() => () => Promise.reject(new Error('down')))

vi.mock('../../features/settings', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../features/settings')>()),
  meUpdateSettings: fail,
}))
vi.mock('../../features/auth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../features/auth')>()),
  useSettings: () => ({ data: { notifyDeadline: true, locale: 'ko', profilePublic: true, careerStatusVisibility: 'everyone', contactVisibility: 'accepted', hideFromCurrentCompany: false } }),
  useAuthMe: () => ({ data: undefined }),
  useBlocks: () => ({ data: undefined }),
  useSignOut: () => vi.fn(),
}))
vi.mock('../../features/profile', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../features/profile')>()),
  MySide: () => null,
}))
vi.mock('../../features/postings/api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../features/postings/api/fetchers')>()),
  postingsBookmark: () => Promise.reject(new ApiError('down', 'INTERNAL', 500)),
}))
vi.mock('../../features/profile/api/fetchers', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../features/profile/api/fetchers')>()),
  profilesUnfollow: fail,
}))

const roots: Root[] = []

const press = async (node: ReactNode, pick: (page: HTMLElement) => HTMLElement) => {
  sessionStore.save({ accessToken: 'a', refreshToken: 'r', expiresIn: 900, user: { id: 'u', displayName: '라온', locale: 'ko', accountType: 'PERSONAL', companyId: null, companyRole: null } })
  const page = document.body.appendChild(document.createElement('div'))
  const root = createRoot(page)
  roots.push(root)
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
        <MemoryRouter>{node}</MemoryRouter>
      </QueryClientProvider>,
    ),
  )
  await act(async () => {
    pick(page).click()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  return document.querySelector('[role="alert"]')?.textContent
}

afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()))
  sessionStore.clear()
  document.body.innerHTML = ''
})

describe('a change that the server does not take', () => {
  it('says so for a setting', async () => {
    expect(await press(<SettingsPage />, (page) => page.querySelector<HTMLElement>('input[type="checkbox"], [role="switch"]')!)).toContain('설정을 저장하지 못했어요')
  })

  it('says so for a bookmark', async () => {
    const posting = { id: 'p1', title: '검사', company: '검사 회사', location: '서울', bookmarked: false } as never
    expect(await press(<PostingCard posting={posting} />, (page) => page.querySelector<HTMLElement>('.bm')!)).toContain('북마크를 바꾸지 못했어요')
  })

  it('says so for unfollowing', async () => {
    const profile = { userId: 'u2', displayName: '검사', headline: '' } as never
    expect(await press(<ul><FollowRow profile={profile} /></ul>, (page) => page.querySelector('button')!)).toContain('팔로우를 바꾸지 못했어요')
  })
})
