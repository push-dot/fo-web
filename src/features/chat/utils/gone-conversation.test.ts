import { ApiError } from '@push/api-client'
import { expect, it } from 'vitest'
import { CHAT_GONE, streamErrorText } from '../constants'

it('does not ask to resend into a deleted conversation', () => {
  expect(streamErrorText(new ApiError('not found', 'NOT_FOUND', 404))).toBe(CHAT_GONE)
})
