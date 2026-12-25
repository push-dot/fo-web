import { ApiError } from '../api/schemas'
import { COMPANY_EXISTS_COPY, VERIFY_CLOSED_COPY, VERIFY_FAILED_COPY, VERIFY_RETRY, VERIFY_SUSPENDED_COPY } from '../constants'

export const verifyFailure = (caught: unknown): string => {
  if (!(caught instanceof ApiError)) return VERIFY_FAILED_COPY
  if (caught.code === 'COMPANY_EXISTS') return COMPANY_EXISTS_COPY
  if (caught.code !== 'BUSINESS_NOT_VERIFIED') return VERIFY_FAILED_COPY
  if (caught.details?.reason === 'SUSPENDED') return VERIFY_SUSPENDED_COPY
  return caught.details?.reason === 'CLOSED' ? VERIFY_CLOSED_COPY : VERIFY_RETRY
}
