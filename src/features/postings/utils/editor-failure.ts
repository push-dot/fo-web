import { ApiError } from '@push/api-client'
import { EDITOR_CONFLICT, EDITOR_FAILED } from '../constants'

export const editorFailure = (error: unknown) => {
  if (error instanceof ApiError && (error.status === 409 || error.code === 'REVISION_CONFLICT')) return /[가-힣]/.test(error.message) ? error.message : EDITOR_CONFLICT
  return EDITOR_FAILED
}
