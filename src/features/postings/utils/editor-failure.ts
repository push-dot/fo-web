import { ApiError } from '@push/api-client'
import { EDITOR_CONFLICT, EDITOR_FAILED } from '../constants'
import { serverReason } from '../../../shared/utils/server-reason'

export const editorFailure = (error: unknown, fallback: string = EDITOR_FAILED) => {
  const reason = serverReason(error)
  if (reason) return reason
  if (error instanceof ApiError && (error.status === 409 || error.code === 'REVISION_CONFLICT')) return /[가-힣]/.test(error.message) ? error.message : EDITOR_CONFLICT
  return fallback
}
