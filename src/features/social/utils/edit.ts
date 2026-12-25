import { ApiError, type PostCategory } from '@push/api-client'

import { serverReason } from '../../../shared/utils/server-reason'
import { EDIT_COPY, PICTURE_COPY } from '../constants'

export type Edited = { editedAt?: string | null }

export type PostChanges = { title?: string; body?: string; category?: PostCategory; imageKeys?: string[] }

export const editedMark = (item: object) => ((item as Edited).editedAt ? ` · ${EDIT_COPY.edited}` : '')

export const imageKeyOfUrl = (url: string) => decodeURIComponent(url.slice(url.lastIndexOf('/') + 1))

export const editFailure = (error: unknown, kind: 'post' | 'comment') => {
  if (!(error instanceof ApiError)) return EDIT_COPY.failed
  if (error.status === 404) return EDIT_COPY.gone[kind]
  if (error.status === 403) return EDIT_COPY.refused[kind]
  if (error.status === 0) return PICTURE_COPY.unreachable
  return serverReason(error) ?? EDIT_COPY.failed
}
