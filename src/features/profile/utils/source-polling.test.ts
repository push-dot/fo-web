import { describe, expect, it } from 'vitest'
import { SOURCE_POLL_INTERVAL_MS, SOURCE_POLL_LIMIT_MS } from '../../../shared/config/documents'
import { sourcePollActive } from './source-polling'

describe('source polling', () => {
  it('polls every 2 seconds for at most 60 seconds', () => {
    expect(SOURCE_POLL_INTERVAL_MS).toBe(2000)
    expect(SOURCE_POLL_LIMIT_MS).toBe(60_000)
    expect(sourcePollActive(1000, true, false, 1000)).toBe(true)
    expect(sourcePollActive(1000, true, false, 60_999)).toBe(true)
    expect(sourcePollActive(1000, true, false, 61_000)).toBe(false)
  })

  it('does not poll before an upload, after the check, or while hidden', () => {
    expect(sourcePollActive(null, true, false, 1000)).toBe(false)
    expect(sourcePollActive(1000, false, false, 1000)).toBe(false)
    expect(sourcePollActive(1000, true, true, 1000)).toBe(false)
  })
})
