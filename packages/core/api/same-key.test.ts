import { ApiError } from '@push/api-client'
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'

import { http } from './client'
import { authConfirmPasswordReset, authEmailSignupCode, authEmailSignupPhone, authEmailVerify, authPhoneVerify, calendarCreate, meAddLink, postingsCreate } from './operations'

const lost = () => new ApiError('offline', 'NETWORK_ERROR', 0)
const running = () => new ApiError('still running', 'IDEMPOTENCY_CONFLICT', 409)

const calls = [
  ['auth/phone/verify', (value: string) => authPhoneVerify({ phone: '+821000000000', code: value })],
  ['auth/email/signup/code', (value: string) => authEmailSignupCode('a@b.co', value)],
  ['auth/email/signup/phone', (value: string) => authEmailSignupPhone('token', '+821000000000', value)],
  ['auth/email/verify', (value: string) => authEmailVerify('token', value)],
  ['auth/email/password-reset/confirm', (value: string) => authConfirmPasswordReset('token', value)],
  ['calendar/events', (value: string) => calendarCreate({ type: 'INTERVIEW', title: value, startsAt: '2026-12-28T01:00:00Z', endsAt: '2026-12-28T02:00:00Z', timeZone: 'UTC' })],
  ['postings', (value: string) => postingsCreate({ title: value } as Parameters<typeof postingsCreate>[0])],
  ['me/links', (value: string) => meAddLink({ url: `https://example.com/${value}` })],
] as const

describe.each(calls)('%s', (path, send) => {
  let post: MockInstance<typeof http.post>
  const keys = () => post.mock.calls.map(([, options]) => options?.idempotencyKey)

  beforeEach(() => {
    post = vi.spyOn(http, 'post')
    post.mockReset().mockResolvedValue({ data: {} })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('sends the same key when the answer to the first try was lost, and a new one afterwards', async () => {
    post.mockRejectedValueOnce(lost())
    await expect(send('111111')).rejects.toThrow()
    await send('111111')
    await send('111111')
    expect(post.mock.calls[0]?.[0]).toBe(path)
    expect(keys()[1]).toBe(keys()[0])
    expect(keys()[2]).not.toBe(keys()[0])
  })

  it('sends another key for a changed entry, after a refusal and after ten minutes', async () => {
    vi.useFakeTimers()
    post.mockRejectedValueOnce(lost()).mockRejectedValueOnce(lost()).mockRejectedValueOnce(new ApiError('wrong', 'CODE_INVALID', 400)).mockRejectedValueOnce(lost())
    await expect(send('222222')).rejects.toThrow()
    await expect(send('333333')).rejects.toThrow()
    await expect(send('333333')).rejects.toThrow()
    await expect(send('333333')).rejects.toThrow()
    vi.advanceTimersByTime(600_001)
    await send('333333')
    const [first, changed, again, fresh, late] = keys()
    expect(changed).not.toBe(first)
    expect(again).toBe(changed)
    expect(fresh).not.toBe(again)
    expect(late).not.toBe(fresh)
  })

  it('asks again with the same key while the first try runs, then reports the connection', async () => {
    vi.useFakeTimers()
    post.mockRejectedValueOnce(running())
    const done = send('444444')
    await vi.advanceTimersByTimeAsync(1_500)
    await done
    expect(keys()).toEqual([keys()[0], keys()[0]])
    post.mockReset().mockRejectedValue(running())
    const failed = expect(send('555555')).rejects.toMatchObject({ code: 'NETWORK_ERROR', status: 0 })
    await vi.advanceTimersByTimeAsync(10_000)
    await failed
    expect(post).toHaveBeenCalledTimes(4)
  })
})
