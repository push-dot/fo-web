import { ApiError } from '@push/api-client'
import { POSTING_ID } from '../constants'

export const isPostingId = (id: string) => POSTING_ID.test(id)

export const isPostingGone = (error: unknown) => error instanceof ApiError && error.status === 404
