import { ApiError } from '@push/api-client'
import { uploadRefusal } from '@web/core/utils/masking'

import { IMAGE_MAX_BYTES, IMAGE_TOO_LARGE } from '@web/core/utils/image-limit'
import { DOCUMENT_BLANK_FILE, PHOTO_TYPES, PROFILE_PHOTO } from '../constants'

export const photoProblem = (file: Pick<File, 'type' | 'size'>) => {
  if (!PHOTO_TYPES.includes(file.type)) return PROFILE_PHOTO.wrongType
  if (file.size === 0) return DOCUMENT_BLANK_FILE
  return file.size > IMAGE_MAX_BYTES ? IMAGE_TOO_LARGE : null
}

export const photoFailure = (error: unknown) => {
  if (!(error instanceof ApiError)) return PROFILE_PHOTO.failed
  const refusal = uploadRefusal(error)
  if (refusal) return refusal
  if (error.status === 0) return PROFILE_PHOTO.unreachable
  if (error.status === 413) return IMAGE_TOO_LARGE
  return error.status === 400 ? PROFILE_PHOTO.wrongType : PROFILE_PHOTO.failed
}
