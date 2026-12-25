import { ApiError } from '@push/api-client'
import { describe, expect, it } from 'vitest'

import { EDIT_COPY, PICTURE_COPY } from '../constants'
import { editedMark, editFailure, imageKeyOfUrl } from './edit'

describe('editing', () => {
  it('marks only what was edited', () => {
    expect(editedMark({ editedAt: '2026-12-25T00:00:00Z' })).toBe(` · ${EDIT_COPY.edited}`)
    expect(editedMark({ editedAt: null })).toBe('')
    expect(editedMark({})).toBe('')
  })

  it('reads a key back from a picture address', () => {
    expect(imageKeyOfUrl('/api/v1/uploads/images/a%2Fb.png')).toBe('a/b.png')
  })

  it('says why a change was not saved', () => {
    expect(editFailure(new ApiError('gone', 'NOT_FOUND', 404), 'comment')).toBe(EDIT_COPY.gone.comment)
    expect(editFailure(new ApiError('no', 'FORBIDDEN', 403), 'post')).toBe(EDIT_COPY.refused.post)
    expect(editFailure(new ApiError('offline', 'NETWORK_ERROR', 0), 'post')).toBe(PICTURE_COPY.unreachable)
  })
})
