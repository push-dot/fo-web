import { ApiError } from '@push/api-client'
import { describe, expect, it } from 'vitest'

import { stageConflict, stagePostingClosed } from './applicant-stage'

describe('stageConflict', () => {
  it('is true only for 409 REVISION_CONFLICT', () => {
    expect(stageConflict(new ApiError('resource was modified', 'REVISION_CONFLICT', 409))).toBe(true)
    expect(stageConflict(new ApiError('이미 끝난 지원이에요', 'INVALID_TRANSITION', 409))).toBe(false)
    expect(stageConflict(new Error('network'))).toBe(false)
  })
})

describe('stagePostingClosed', () => {
  it('is true only for INVALID_TRANSITION with reason POSTING_CLOSED', () => {
    expect(stagePostingClosed(new ApiError('posting is closed', 'INVALID_TRANSITION', 409, { reason: 'POSTING_CLOSED' }))).toBe(true)
    expect(stagePostingClosed(new ApiError('terminal stage', 'INVALID_TRANSITION', 409, null))).toBe(false)
    expect(stagePostingClosed(new ApiError('resource was modified', 'REVISION_CONFLICT', 409, { reason: 'POSTING_CLOSED' }))).toBe(false)
  })
})
