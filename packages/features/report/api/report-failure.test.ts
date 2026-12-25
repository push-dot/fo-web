import { ApiError } from '@push/api-client'
import { describe, expect, it } from 'vitest'

import { REPORT_COPY } from '../constants'
import { reportFailure } from './hooks'

describe('an answer to a report', () => {
  it('says gone, the daily limit, and a lost connection', () => {
    expect(reportFailure(new ApiError('gone', 'NOT_FOUND', 404), 'comment')).toBe(REPORT_COPY.gone.comment)
    expect(reportFailure(new ApiError('many', 'RATE_LIMITED', 429), 'post')).toBe(REPORT_COPY.limit)
    expect(reportFailure(new ApiError('offline', 'NETWORK_ERROR', 0), 'user')).toBe(REPORT_COPY.unreachable)
    expect(reportFailure(new ApiError('boom', 'INTERNAL', 500), 'post')).toBe(REPORT_COPY.failed)
  })
})
