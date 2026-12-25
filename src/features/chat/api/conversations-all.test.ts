import { expect, it, vi } from 'vitest'
import { conversationsAll } from './fetchers'

const list = vi.hoisted(() => vi.fn())
vi.mock('../../../../packages/core/api/operations', async (importOriginal) => ({ ...(await importOriginal<object>()), conversationsList: list }))

it('loads every page of conversations', async () => {
  list
    .mockResolvedValueOnce({ data: [1], page: { hasMore: true, nextCursor: 'n' } })
    .mockResolvedValueOnce({ data: [2], page: { hasMore: false, nextCursor: null } })
  expect((await conversationsAll()).data).toEqual([1, 2])
  expect(list).toHaveBeenLastCalledWith({ audience: 'EMPLOYER', limit: 100, cursor: 'n' })
})
