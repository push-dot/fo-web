import { ApiError } from '@push/api-client'
import { APPLY_CONSENT_ERROR, APPLY_CONSENT_REQUIRED_ERROR } from './apply-copy'

export const isConsentError = (error: unknown) =>
  error instanceof ApiError &&
  ((error.status === 403 && error.code === 'APPLY_CONSENT_REQUIRED') ||
    (error.status === 400 && error.code === 'VALIDATION_ERROR' && error.details?.field === 'companyConsent.version'))

export const consentMessage = (error: unknown) =>
  error instanceof ApiError && error.code === 'APPLY_CONSENT_REQUIRED' ? APPLY_CONSENT_REQUIRED_ERROR : APPLY_CONSENT_ERROR

export const isSamplePostingError = (error: unknown) =>
  error instanceof ApiError && error.status === 409 && error.code === 'SAMPLE_POSTING'

export const isApplicationWithdrawnError = (error: unknown) =>
  error instanceof ApiError && error.status === 409 && error.code === 'APPLICATION_WITHDRAWN'

export const isDeadlinePassedError = (error: unknown) =>
  error instanceof ApiError && error.status === 409 && error.code === 'POSTING_DEADLINE_PASSED'

export const isOriginalRemovedError = (error: unknown) =>
  error instanceof ApiError && error.status === 409 && error.code === 'FILE_ORIGINAL_REMOVED'

export const isFileNotCheckedError = (error: unknown) =>
  error instanceof ApiError && error.status === 409 && error.code === 'FILE_NOT_CHECKED'

export const errorSourceId = (error: unknown) =>
  error instanceof ApiError && typeof error.details?.sourceId === 'string' ? error.details.sourceId : null