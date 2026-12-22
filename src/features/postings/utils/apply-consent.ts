import { ApiError } from '@push/api-client'

export const isConsentError = (error: unknown) =>
  error instanceof ApiError &&
  ((error.status === 403 && error.code === 'APPLY_CONSENT_REQUIRED') ||
    (error.status === 400 && error.code === 'VALIDATION_ERROR' && error.details?.field === 'companyConsent.version'))