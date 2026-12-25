import { afterEach, describe, expect, it, vi } from 'vitest'

import { withTimeout } from './with-timeout'

describe('withTimeout', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('works where AbortSignal.timeout does not exist and clears its timer', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('AbortSignal', {})
    await expect(withTimeout(1000, async () => 'ok')).resolves.toBe('ok')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('ends the wait for a body that never arrives, and tells the request to stop', async () => {
    vi.useFakeTimers()
    let seen: AbortSignal | undefined
    const waiting = withTimeout(1000, async (signal) => {
      seen = signal
      return new Promise(() => {})
    })
    const ended = expect(waiting).rejects.toThrow('timed out')
    await vi.advanceTimersByTimeAsync(1000)
    await ended
    expect(seen?.aborted).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })
})
