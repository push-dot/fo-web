import { describe, expect, it, vi } from 'vitest'

import { postingsMine } from '../../postings'
import { postingsApplicants } from './fetchers'

const calls = vi.hoisted(() => ({ applicants: vi.fn(), mine: vi.fn() }))

vi.mock('../../../../packages/core/api/operations', async (original) => ({ ...(await original<object>()), postingsApplicants: calls.applicants, postingsMine: calls.mine }))

const page = (ids: number[], nextCursor: string | null) => ({ data: ids, page: { hasMore: nextCursor !== null, nextCursor } })

describe('company lists longer than one server page', () => {
  it('reads every applicant of a stage, so the 101st is reachable', async () => {
    calls.applicants.mockResolvedValueOnce(page([1], 'next')).mockResolvedValueOnce(page([2], null))

    const answer = await postingsApplicants('p1', { stage: 'APPLIED' })

    expect(answer).toEqual(page([1, 2], null))
    expect(calls.applicants.mock.calls).toEqual([
      ['p1', { stage: 'APPLIED', limit: 100 }],
      ['p1', { stage: 'APPLIED', limit: 100, cursor: 'next' }],
    ])
  })

  it('reads every posting of the company', async () => {
    calls.mine.mockResolvedValueOnce(page([1], 'next')).mockResolvedValueOnce(page([2], null))

    await expect(postingsMine()).resolves.toEqual(page([1, 2], null))
  })
})
