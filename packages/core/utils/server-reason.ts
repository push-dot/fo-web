import { ApiError } from '@push/api-client'

const UNFIT_CODES = new Set(['VALIDATION_ERROR', 'FORBIDDEN', 'UNAUTHORIZED', 'NOT_CONFIGURED', 'APPLY_CONSENT_REQUIRED'])

export const serverReason = (error: unknown) =>
  error instanceof ApiError && error.status >= 400 && error.status < 500 && !UNFIT_CODES.has(error.code) && /[가-힣]/.test(error.userMessage ?? '')
    ? error.userMessage
    : undefined

export const unanswered = (error: unknown) => error instanceof ApiError && error.status === 0

export const unavailable = (error: unknown) => error instanceof ApiError && (error.status === 403 || error.status === 404)

export const readFailed = ({ isError, data, error }: { isError: boolean; data: unknown; error: unknown }) =>
  isError && (data === undefined || !(error instanceof ApiError && (error.status === 0 || error.status === 429 || error.status >= 500)))

export const profileChanged = (error: unknown) => error instanceof ApiError && error.code === 'PROFILE_CHANGED'
