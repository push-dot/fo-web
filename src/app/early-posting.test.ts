// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'
import { api } from '../shared/api/client'
import { askPostingEarly } from './early-posting'
import { queryClient } from './query-client'

const get = vi.spyOn(api.postings, 'get').mockImplementation(async (id) => ({ id }) as Awaited<ReturnType<typeof api.postings.get>>)

const stored = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => void stored.set(key, value) })

afterEach(() => {
  queryClient.clear()
  stored.clear()
  get.mockClear()
})

const ask = (id: string) => askPostingEarly({ params: { id } } as unknown as Parameters<typeof askPostingEarly>[0])

it('asks for a posting before its page arrives and keeps the copy for offline', async () => {
  const id = '0b6f7c1e-5a0d-4c59-9a57-2f1f0c1a9b11'
  expect(ask(id)).toBeNull()
  await vi.waitFor(() => expect(queryClient.getQueryData(['posting', id])).toEqual({ id }))
  expect(get).toHaveBeenCalledTimes(1)
  expect([...stored.values()].join()).toContain(id)
})

it('asks for nothing when the address is not a posting id', () => {
  ask('p1')
  expect(get).not.toHaveBeenCalled()
})
