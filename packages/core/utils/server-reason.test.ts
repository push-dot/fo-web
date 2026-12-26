import { ApiError } from '@push/api-client'
import { describe, expect, it } from 'vitest'

import { readFailed, serverReason } from './server-reason'

const error = (status: number, userMessage?: string) => new ApiError('x', 'X', status, null, userMessage)

describe('serverReason', () => {
  it('leaves our own words for the sentences that do not help a person', () => {
    for (const code of ['VALIDATION_ERROR', 'FORBIDDEN', 'UNAUTHORIZED', 'NOT_CONFIGURED', 'APPLY_CONSENT_REQUIRED'])
      expect(serverReason(new ApiError('x', code, 403, null, '권한을 확인해 주세요.'))).toBeUndefined()
  })

  it('gives the Korean sentence of a 4xx answer only', () => {
    expect(serverReason(error(409, '이미 처리했어요.'))).toBe('이미 처리했어요.')
    expect(serverReason(error(409, 'Already handled.'))).toBeUndefined()
    expect(serverReason(error(409))).toBeUndefined()
    expect(serverReason(error(500, '잠시 문제가 생겼어요.'))).toBeUndefined()
    expect(serverReason(error(0, '연결이 안 돼요.'))).toBeUndefined()
    expect(serverReason(new Error('offline'))).toBeUndefined()
  })
})

describe('readFailed', () => {
  it('keeps what was read through no answer, a 429 and a 5xx, and drops it on a refusal', () => {
    const after = (status: number) => readFailed({ isError: true, data: {}, error: error(status) })
    for (const status of [0, 429, 500]) expect(after(status), String(status)).toBe(false)
    for (const status of [401, 403, 404]) expect(after(status), String(status)).toBe(true)
  })
})
