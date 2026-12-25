import { ApiError } from '@push/api-client'

export const isProfileGone = (error: unknown) => error instanceof ApiError && error.status === 404
