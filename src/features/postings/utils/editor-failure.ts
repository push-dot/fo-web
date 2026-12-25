import { ApiError } from '@push/api-client'
import { EDITOR_CONFLICT, EDITOR_FAILED, EDITOR_FIELDS, editorFieldRefused } from '../constants'
import { serverReason } from '../../../shared/utils/server-reason'

export const editorFailure = (error: unknown, fallback: string = EDITOR_FAILED) => {
  const reason = serverReason(error)
  if (reason) return reason
  const field = error instanceof ApiError && error.code === 'VALIDATION_ERROR' ? error.details?.field : undefined
  const named = EDITOR_FIELDS.find(([, keys]) => keys.includes(String(field)))
  if (named) return editorFieldRefused(named[0])
  if (error instanceof ApiError && (error.status === 409 || error.code === 'REVISION_CONFLICT')) return /[가-힣]/.test(error.message) ? error.message : EDITOR_CONFLICT
  return fallback
}
