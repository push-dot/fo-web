import { ApiError } from '@push/api-client'
import { describe, expect, it } from 'vitest'

import { IMAGE_MAX_BYTES, IMAGE_TOO_LARGE } from '../../../shared/utils/image-limit'
import { PICTURE_COPY } from '../constants'
import { pictureProblem, postFailure } from './picture-problem'

describe('a picture for a post', () => {
  it('says why it cannot go up before anything is sent', () => {
    expect(pictureProblem({ type: 'image/gif', size: 6 })).toBe(PICTURE_COPY.wrongType)
    expect(pictureProblem({ type: 'image/png', size: 0 })).toBe(PICTURE_COPY.blank)
    expect(pictureProblem({ type: 'image/png', size: IMAGE_MAX_BYTES + 1 })).toBe(IMAGE_TOO_LARGE)
    expect(pictureProblem({ type: 'image/webp', size: IMAGE_MAX_BYTES })).toBeNull()
  })

  it('names a lost connection', () => {
    expect(postFailure(new ApiError('offline', 'NETWORK_ERROR', 0))).toBe(PICTURE_COPY.unreachable)
  })
})
