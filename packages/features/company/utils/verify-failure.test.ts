import { ApiError } from '@push/api-client'
import { expect, it } from 'vitest'
import { VERIFY_CLOSED_COPY, VERIFY_FAILED_COPY, VERIFY_RETRY, VERIFY_SUSPENDED_COPY } from '../constants'
import { verifyFailure } from './verify-failure'

const refused = (code: string, reason?: string) => new ApiError('x', code, 422, reason ? { reason } : null)

it('blames the typed details only when the tax office does', () => {
  expect(verifyFailure(refused('BUSINESS_NOT_VERIFIED', 'MISMATCH'))).toBe(VERIFY_RETRY)
  expect(verifyFailure(refused('BUSINESS_NOT_VERIFIED', 'SUSPENDED'))).toBe(VERIFY_SUSPENDED_COPY)
  expect(verifyFailure(refused('BUSINESS_NOT_VERIFIED', 'CLOSED'))).toBe(VERIFY_CLOSED_COPY)
  expect(verifyFailure(refused('PROVIDER_ERROR'))).toBe(VERIFY_FAILED_COPY)
  expect(verifyFailure(new TypeError('offline'))).toBe(VERIFY_FAILED_COPY)
})
