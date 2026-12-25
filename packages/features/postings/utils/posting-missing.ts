import { ApiError } from '@push/api-client'

const POSTING_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const isPostingId = (id: string) => POSTING_ID.test(id)

export const isPostingGone = (error: unknown) => error instanceof ApiError && error.status === 404
