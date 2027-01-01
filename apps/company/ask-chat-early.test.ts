// @vitest-environment happy-dom
import { QueryObserver } from '@tanstack/react-query'
import { afterEach, expect, it, vi } from 'vitest'
import { api } from '@web/core/api/client'
import { sessionStore } from '@web/core/session/session'
import { queryClient } from '@web/shell/query-client'
import { askChatEarly } from './ask-chat-early'

const empty = { data: [], page: { hasMore: false, nextCursor: null } }
const asked = [
  vi.spyOn(api.me, 'settings').mockResolvedValue({} as Awaited<ReturnType<typeof api.me.settings>>),
  vi.spyOn(api.postings, 'mine').mockResolvedValue(empty as unknown as Awaited<ReturnType<typeof api.postings.mine>>),
  vi.spyOn(api.conversations, 'list').mockResolvedValue(empty as unknown as Awaited<ReturnType<typeof api.conversations.list>>),
]
const load = vi.spyOn(sessionStore, 'load')
const signedIn = (accountType?: string) => load.mockReturnValue(accountType ? ({ user: { accountType } } as ReturnType<typeof sessionStore.load>) : null)
const calls = () => asked.map((spy) => spy.mock.calls.length)

afterEach(() => {
  queryClient.clear()
  vi.clearAllMocks()
})

it('asks the three chat reads once, and the page that draws later asks no more', async () => {
  signedIn('EMPLOYER')
  expect(askChatEarly()).toBeNull()
  await vi.waitFor(() => expect(queryClient.isFetching()).toBe(0))
  for (const key of ['settings', 'company-postings', 'employer-conversations']) {
    const leave = new QueryObserver(queryClient, { queryKey: [key], queryFn: () => Promise.reject(new Error('asked again')) }).subscribe(() => {})
    expect(queryClient.isFetching()).toBe(0)
    leave()
  }
  expect(calls()).toEqual([1, 1, 1])
})

it.each([undefined, 'PERSONAL'])('asks nothing for %s', (accountType) => {
  signedIn(accountType)
  askChatEarly()
  expect(calls()).toEqual([0, 0, 0])
})
