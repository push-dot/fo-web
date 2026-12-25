import { ApiError } from '@push/api-client'

import { IMAGE_MAX_BYTES, IMAGE_TOO_LARGE } from '../../../shared/utils/image-limit'
import { serverReason } from '../../../shared/utils/server-reason'
import { PICTURE_COPY, PICTURE_TYPES } from '../constants'

export const pictureProblem = (file: Pick<File, 'type' | 'size'>) => {
  if (!PICTURE_TYPES.includes(file.type)) return PICTURE_COPY.wrongType
  if (file.size === 0) return PICTURE_COPY.blank
  return file.size > IMAGE_MAX_BYTES ? IMAGE_TOO_LARGE : null
}

export const postFailure = (error: unknown) => {
  if (error instanceof ApiError && error.status === 0) return PICTURE_COPY.unreachable
  if (error instanceof ApiError && error.status === 413) return IMAGE_TOO_LARGE
  return serverReason(error) ?? PICTURE_COPY.failed
}
